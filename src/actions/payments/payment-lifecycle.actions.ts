"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { PAYMENT_REVIEW_STATUS, PAYMENT_STATUS } from "@/constants/payments";
import { db } from "@/db/client";
import { reviewGuard } from "@/db/queries/payment-review";
import { lockTeamForWrite } from "@/db/queries/team-authz";
import {
  attendance,
  matchReservations,
  matchSessions,
  payments,
  teams,
  user,
} from "@/db/schema";
import { withAction, withAuthAction } from "@/lib/action-helpers";
import { trackServerEvent } from "@/lib/analytics-server";
import { auth } from "@/lib/auth";
import { notifyPaymentValidationRequired } from "@/lib/notifications";
import { canActOnReservation } from "@/lib/reservation-access";
import { classifyErrorSafely } from "@/lib/safe-error";
import { can, isTeamArchived } from "@/lib/team-authz";
import {
  createPaymentSchema,
  PAYMENT_METHODS,
  paymentReviewSchema,
} from "@/schemas/payments.schema";

const updatePaymentStatusSchema = paymentReviewSchema.extend({
  amountCents: z.number().int().nonnegative(),
  currency: z.string().length(3),
  status: z.enum([
    PAYMENT_REVIEW_STATUS.APPROVED,
    PAYMENT_REVIEW_STATUS.REJECTED,
  ]),
});

// What the payer needs. The manager's note and who recorded the payment stay
// on the server.
const payerPaymentFields = {
  id: payments.id,
  status: payments.status,
  method: payments.method,
};

const paymentUnavailable = {
  success: false as const,
  error: { code: "FORBIDDEN" },
};

export const createPayment = withAction(createPaymentSchema, async data => {
  const { declared, matchReservationId, method } = data;
  if (!(await canActOnReservation(matchReservationId)))
    return paymentUnavailable;

  const [scope] = await db
    .select({ teamId: matchSessions.teamId, eventId: matchSessions.id })
    .from(matchReservations)
    .innerJoin(
      matchSessions,
      eq(matchSessions.id, matchReservations.matchSessionId),
    )
    .where(eq(matchReservations.id, matchReservationId))
    .limit(1);
  if (!scope) return paymentUnavailable;

  const result = await db.transaction(async tx => {
    await lockTeamForWrite(tx, scope.teamId);
    await tx
      .select({ id: matchSessions.id })
      .from(matchSessions)
      .where(eq(matchSessions.id, scope.eventId))
      .for("update");
    const [context] = await tx
      .select({
        attendanceStatus: attendance.status,
        reservationStatus: matchReservations.status,
        eventStatus: matchSessions.status,
        priceCents: matchSessions.priceCents,
        currency: matchSessions.currency,
        archivedAt: teams.archivedAt,
        eventTitle: matchSessions.title,
        managerId: teams.ownerId,
        athleteName: user.name,
      })
      .from(matchReservations)
      .innerJoin(
        matchSessions,
        eq(matchSessions.id, matchReservations.matchSessionId),
      )
      .innerJoin(teams, eq(teams.id, matchSessions.teamId))
      .innerJoin(user, eq(user.id, matchReservations.playerId))
      .innerJoin(
        attendance,
        and(
          eq(attendance.matchSessionId, matchReservations.matchSessionId),
          eq(attendance.playerId, matchReservations.playerId),
        ),
      )
      .where(
        and(
          eq(matchReservations.id, matchReservationId),
          eq(matchSessions.id, scope.eventId),
        ),
      )
      .limit(1);

    if (context?.archivedAt != null)
      return { success: false as const, error: { code: "TEAM_ARCHIVED" } };
    if (
      context?.attendanceStatus !== "confirmed" ||
      context.reservationStatus === "cancelled"
    ) {
      return {
        success: false as const,
        error: { code: "ATTENDANCE_NOT_CONFIRMED" },
      };
    }
    if (["cancelled", "canceled"].includes(context.eventStatus)) {
      return { success: false as const, error: { code: "EVENT_CANCELLED" } };
    }
    if (!context.priceCents || context.priceCents <= 0)
      return {
        success: false as const,
        error: { code: "PAYMENT_NOT_REQUIRED" },
      };

    const status = declared
      ? PAYMENT_STATUS.PAID_UNVERIFIED
      : PAYMENT_STATUS.PENDING;
    const current = await tx.query.payments.findFirst({
      columns: { id: true, status: true, method: true },
      extras: { revision: sql<string>`xmin::text`.as("payment_revision") },
      where: eq(payments.matchReservationId, matchReservationId),
    });
    const notification =
      declared && context.managerId
        ? {
            managerId: context.managerId,
            athleteName: context.athleteName,
            eventTitle: context.eventTitle,
            eventId: scope.eventId,
          }
        : undefined;

    if (current) {
      const { revision, ...existing } = current;
      const retry =
        existing.status === PAYMENT_STATUS.REJECTED ||
        existing.status === PAYMENT_STATUS.FAILED;
      const pendingChange =
        existing.status === PAYMENT_STATUS.PENDING &&
        (existing.method !== method || declared);
      if (!retry && !pendingChange)
        return { success: true as const, data: existing };
      const [updated] = await tx
        .update(payments)
        .set({
          method,
          ...(retry && {
            amountCents: context.priceCents,
            currency: context.currency ?? "EUR",
          }),
          status,
          proofRequestStatus: null,
          proofRequestStartedAt: null,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(payments.id, existing.id),
            eq(payments.status, existing.status),
            sql`xmin::text = ${revision}`,
          ),
        )
        .returning(payerPaymentFields);
      if (!updated)
        return { success: false as const, error: { code: "PAYMENT_CHANGED" } };
      return { success: true as const, data: updated, notification };
    }

    const [payment] = await tx
      .insert(payments)
      .values({
        matchReservationId,
        method,
        amountCents: context.priceCents,
        currency: context.currency ?? "EUR",
        status,
      })
      .onConflictDoNothing({ target: payments.matchReservationId })
      .returning(payerPaymentFields);
    if (payment) return { success: true as const, data: payment, notification };
    const concurrent = await tx.query.payments.findFirst({
      columns: { id: true, status: true, method: true },
      where: eq(payments.matchReservationId, matchReservationId),
    });
    return concurrent
      ? { success: true as const, data: concurrent }
      : { success: false as const, error: { code: "PAYMENT_CREATE_FAILED" } };
  });
  if (!result.success) return result;

  if (result.notification) {
    await notifyPaymentValidationRequired({
      ...result.notification,
      paymentId: result.data.id,
    }).catch(() => undefined);
  }
  revalidatePath("/arena/payments");
  revalidatePath(`/arena/events/${scope.eventId}`);
  return { success: true, data: result.data };
});

export const updatePaymentStatus = withAuthAction(
  updatePaymentStatusSchema,
  async (
    currentUser,
    { paymentId, status, version, reviewerId, amountCents, currency },
  ) => {
    if (currentUser.id !== reviewerId)
      return { success: false, error: { code: "FORBIDDEN" } };
    const [paymentRow] = await db
      .select({
        id: payments.id,
        teamId: matchSessions.teamId,
        eventId: matchSessions.id,
      })
      .from(payments)
      .innerJoin(
        matchReservations,
        eq(payments.matchReservationId, matchReservations.id),
      )
      .innerJoin(
        matchSessions,
        eq(matchReservations.matchSessionId, matchSessions.id),
      )
      .where(eq(payments.id, paymentId))
      .limit(1);

    if (!paymentRow) {
      return { success: false, error: { code: "PAYMENT_NOT_FOUND" } };
    }

    const canAccessTeam = await can(
      currentUser.id,
      paymentRow.teamId,
      "payments.manage",
    );
    if (!canAccessTeam) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (await isTeamArchived(paymentRow.teamId)) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    const [changed] = await db.transaction(async tx => {
      await lockTeamForWrite(tx, paymentRow.teamId);
      return tx
        .update(payments)
        .set({
          status,
          proofRequestStatus: null,
          proofRequestStartedAt: null,
          updatedAt: new Date(),
          markedByUserId: currentUser.id,
        })
        .where(
          and(
            eq(payments.amountCents, amountCents),
            eq(payments.currency, currency),
            reviewGuard(
              paymentId,
              paymentRow.teamId,
              currentUser.id,
              version,
              status === PAYMENT_REVIEW_STATUS.APPROVED,
            ),
          ),
        )
        .returning({ id: payments.id });
    });
    if (!changed) return { success: false, error: { code: "PAYMENT_CHANGED" } };

    if (status === PAYMENT_REVIEW_STATUS.APPROVED) {
      await trackServerEvent(currentUser.id, "payment_approved", {
        payment_id: paymentId,
        event_id: paymentRow.eventId,
      }).catch(() => undefined);
    }

    revalidatePath("/arena/payments");
    revalidatePath(`/arena/payments/PAY-${paymentId}`);
    revalidatePath(`/arena/events/${paymentRow.eventId}`);
    revalidatePath(`/event/${paymentRow.eventId}`);

    return { success: true, data: { status } };
  },
);

export async function markPaymentManually(
  eventId: number,
  athleteId: string,
  method: string,
  note?: string,
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false as const, error: "UNAUTHORIZED" };
  }

  const managerId = session.user.id;

  try {
    // Verify manager has access to the team that owns this event
    const [matchSession] = await db
      .select({
        teamId: matchSessions.teamId,
        priceCents: matchSessions.priceCents,
        currency: matchSessions.currency,
      })
      .from(matchSessions)
      .where(eq(matchSessions.id, eventId))
      .limit(1);

    if (!matchSession) {
      return { success: false as const, error: "Evento não encontrado" };
    }

    const input = z
      .object({
        eventId: z.number().int().positive(),
        athleteId: z.string().min(1),
        method: z.enum(PAYMENT_METHODS),
        note: z.string().trim().max(500).optional(),
      })
      .safeParse({ eventId, athleteId, method, note });
    if (!input.success)
      return { success: false as const, error: "VALIDATION_ERROR" };
    if (!matchSession.priceCents || matchSession.priceCents <= 0) {
      return { success: false as const, error: "PAYMENT_NOT_REQUIRED" };
    }

    const result = await db.transaction(async tx => {
      await lockTeamForWrite(tx, matchSession.teamId);
      if (!(await can(managerId, matchSession.teamId, "payments.manage", tx)))
        return "FORBIDDEN";
      if (await isTeamArchived(matchSession.teamId, tx)) return "TEAM_ARCHIVED";

      const [place] = await tx
        .select({ id: attendance.id })
        .from(attendance)
        .where(
          and(
            eq(attendance.matchSessionId, eventId),
            eq(attendance.playerId, athleteId),
            eq(attendance.status, "confirmed"),
          ),
        )
        .for("update");
      if (!place) return "ATTENDANCE_NOT_CONFIRMED";

      const [reservation] = await tx
        .insert(matchReservations)
        .values({
          matchSessionId: eventId,
          playerId: athleteId,
          status: "reserved_unpaid",
        })
        .onConflictDoUpdate({
          target: [
            matchReservations.matchSessionId,
            matchReservations.playerId,
          ],
          set: { updatedAt: new Date() },
        })
        .returning({ id: matchReservations.id });

      const details = {
        status: PAYMENT_STATUS.APPROVED,
        method: input.data.method,
        markedByUserId: managerId,
        manualNote: input.data.note ?? null,
        updatedAt: new Date(),
      };
      const [changed] = await tx
        .insert(payments)
        .values({
          ...details,
          matchReservationId: reservation.id,
          amountCents: matchSession.priceCents ?? 0,
          currency: matchSession.currency ?? "EUR",
        })
        .onConflictDoUpdate({
          target: payments.matchReservationId,
          set: {
            ...details,
            proofRequestStatus: null,
            proofRequestStartedAt: null,
          },
          setWhere: inArray(payments.status, [
            PAYMENT_STATUS.PENDING,
            PAYMENT_STATUS.REJECTED,
            PAYMENT_STATUS.FAILED,
          ]),
        })
        .returning({ id: payments.id });
      return changed ? null : "PAYMENT_CHANGED";
    });
    if (result) return { success: false as const, error: result };

    revalidatePath("/arena/payments");
    revalidatePath(`/arena/events/${eventId}`);
    revalidatePath(`/event/${eventId}`);
    return { success: true as const };
  } catch (error) {
    console.error(
      "payments:markPaymentManually failed",
      classifyErrorSafely(error),
    );
    return { success: false as const, error: "Erro ao registar pagamento" };
  }
}

// eslint-disable-next-line server-auth-actions
// eslint-disable-next-line react-doctor/server-auth-actions
export async function markPaymentAsRefunded(paymentId: number) {
  return await updatePaymentStatusByOwner(paymentId, PAYMENT_STATUS.REFUNDED);
}

// eslint-disable-next-line server-auth-actions
// eslint-disable-next-line react-doctor/server-auth-actions
export async function markPaymentAsCredited(paymentId: number) {
  return await updatePaymentStatusByOwner(paymentId, PAYMENT_STATUS.CREDITED);
}

async function updatePaymentStatusByOwner(paymentId: number, status: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id)
    return { success: false as const, error: "UNAUTHORIZED" };

  const userId = session.user.id;

  const [row] = await db
    .select({
      teamId: matchSessions.teamId,
      eventId: matchSessions.id,
    })
    .from(payments)
    .innerJoin(
      matchReservations,
      eq(matchReservations.id, payments.matchReservationId),
    )
    .innerJoin(
      matchSessions,
      eq(matchSessions.id, matchReservations.matchSessionId),
    )
    .where(eq(payments.id, paymentId))
    .limit(1);

  if (!row)
    return { success: false as const, error: "Pagamento não encontrado" };

  const result = await db.transaction(async tx => {
    await lockTeamForWrite(tx, row.teamId);
    if (!(await can(userId, row.teamId, "payments.manage", tx)))
      return "FORBIDDEN";
    if (await isTeamArchived(row.teamId, tx)) return "TEAM_ARCHIVED";

    const [changed] = await tx
      .update(payments)
      .set({
        status,
        proofRequestStatus: null,
        proofRequestStartedAt: null,
        updatedAt: new Date(),
        markedByUserId: userId,
      })
      .where(
        and(
          eq(payments.id, paymentId),
          inArray(payments.status, [
            PAYMENT_STATUS.APPROVED,
            PAYMENT_STATUS.PAID,
          ]),
        ),
      )
      .returning({ id: payments.id });
    return changed ? null : "PAYMENT_CHANGED";
  });
  if (result) return { success: false as const, error: result };

  revalidatePath(`/arena/events/${row.eventId}`);
  revalidatePath(`/arena/payments`);

  return { success: true as const };
}
