"use server";

import { and, eq, sql } from "drizzle-orm";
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
} from "@/db/schema";
import { withAction, withAuthAction } from "@/lib/action-helpers";
import { trackServerEvent } from "@/lib/analytics-server";
import { auth } from "@/lib/auth";
import { isTerminalPaymentStatus } from "@/lib/payment-status";
import { canActOnReservation } from "@/lib/reservation-access";
import { classifyErrorSafely } from "@/lib/safe-error";
import { can, isTeamArchived } from "@/lib/team-authz";
import {
  createPaymentSchema,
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

export const createPayment = withAction(createPaymentSchema, async data => {
  const { guestAccessToken, matchReservationId, method } = data;
  if (!(await canActOnReservation(matchReservationId, guestAccessToken))) {
    return { success: false, error: { code: "FORBIDDEN" } };
  }

  // Amount and currency always come from the persisted callup, never from
  // the client: an athlete must not be able to register a lower price.
  const matchSessionRow = await db
    .select({
      attendanceStatus: attendance.status,
      priceCents: matchSessions.priceCents,
      currency: matchSessions.currency,
      transferRequiresProof: matchSessions.transferRequiresProof,
      archivedAt: teams.archivedAt,
    })
    .from(matchReservations)
    .innerJoin(
      matchSessions,
      eq(matchSessions.id, matchReservations.matchSessionId),
    )
    .innerJoin(teams, eq(teams.id, matchSessions.teamId))
    .innerJoin(
      attendance,
      and(
        eq(attendance.matchSessionId, matchReservations.matchSessionId),
        eq(attendance.playerId, matchReservations.playerId),
      ),
    )
    .where(eq(matchReservations.id, matchReservationId))
    .limit(1)
    .then(rows => rows[0]);

  if (matchSessionRow?.archivedAt != null) {
    return { success: false, error: { code: "TEAM_ARCHIVED" } };
  }

  // A waiting-list reservation has an ID for promotion, but no payable place.
  if (matchSessionRow?.attendanceStatus !== "confirmed") {
    return { success: false, error: { code: "ATTENDANCE_NOT_CONFIRMED" } };
  }

  if (!matchSessionRow?.priceCents || matchSessionRow.priceCents <= 0) {
    return { success: false, error: { code: "PAYMENT_NOT_REQUIRED" } };
  }

  const initialStatus:
    | typeof PAYMENT_STATUS.PENDING
    | typeof PAYMENT_STATUS.PAID_UNVERIFIED =
    method === "transfer" && !matchSessionRow.transferRequiresProof
      ? PAYMENT_STATUS.PAID_UNVERIFIED
      : PAYMENT_STATUS.PENDING;

  const existing = await db.query.payments.findFirst({
    extras: { revision: sql<string>`xmin::text`.as("payment_revision") },
    where: eq(payments.matchReservationId, matchReservationId),
  });

  if (existing) {
    if (isTerminalPaymentStatus(existing.status)) {
      return { success: true, data: existing };
    }
    if (
      existing.status === PAYMENT_STATUS.REJECTED ||
      existing.status === PAYMENT_STATUS.FAILED
    ) {
      const [updated] = await db
        .update(payments)
        .set({
          method,
          amountCents: matchSessionRow.priceCents,
          currency: matchSessionRow.currency ?? "EUR",
          status: initialStatus,
          proofRequestStatus: null,
          proofRequestStartedAt: null,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(payments.id, existing.id),
            eq(payments.status, existing.status),
            sql`xmin::text = ${existing.revision}`,
          ),
        )
        .returning();
      if (!updated)
        return { success: false, error: { code: "PAYMENT_CHANGED" } };
      return { success: true, data: updated };
    }
    if (
      existing.status === PAYMENT_STATUS.PENDING &&
      existing.method !== method
    ) {
      const [updated] = await db
        .update(payments)
        .set({
          method,
          status: initialStatus,
          proofRequestStatus: null,
          proofRequestStartedAt: null,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(payments.id, existing.id),
            eq(payments.status, existing.status),
            sql`xmin::text = ${existing.revision}`,
          ),
        )
        .returning();
      if (!updated)
        return { success: false, error: { code: "PAYMENT_CHANGED" } };
      return { success: true, data: updated };
    }
    return { success: true, data: existing };
  }

  const [payment] = await db
    .insert(payments)
    .values({
      matchReservationId,
      method,
      amountCents: matchSessionRow.priceCents,
      currency: matchSessionRow.currency ?? "EUR",
      status: initialStatus,
    })
    .onConflictDoNothing({ target: payments.matchReservationId })
    .returning();

  if (payment) {
    return { success: true, data: payment };
  }

  const concurrent = await db.query.payments.findFirst({
    where: eq(payments.matchReservationId, matchReservationId),
  });
  if (!concurrent) {
    return { success: false, error: { code: "PAYMENT_CREATE_FAILED" } };
  }
  return { success: true, data: concurrent };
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

    const canAccess = await can(
      managerId,
      matchSession.teamId,
      "payments.manage",
    );
    if (!canAccess) {
      return { success: false as const, error: "Sem permissão" };
    }
    if (await isTeamArchived(matchSession.teamId)) {
      return { success: false as const, error: "Equipa arquivada" };
    }

    // Upsert reservation
    const [reservation] = await db
      .insert(matchReservations)
      .values({
        matchSessionId: eventId,
        playerId: athleteId,
        status: "reserved_unpaid",
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [matchReservations.matchSessionId, matchReservations.playerId],
        set: { updatedAt: new Date() },
      })
      .returning();

    await db
      .insert(payments)
      .values({
        matchReservationId: reservation.id,
        amountCents: matchSession.priceCents ?? 0,
        currency: matchSession.currency ?? "EUR",
        method,
        status: PAYMENT_STATUS.APPROVED,
        markedByUserId: managerId,
        manualNote: note ?? null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: payments.matchReservationId,
        set: {
          status: PAYMENT_STATUS.APPROVED,
          method,
          markedByUserId: managerId,
          manualNote: note ?? null,
          updatedAt: new Date(),
        },
      });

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

  if (await isTeamArchived(row.teamId)) {
    return { success: false as const, error: "TEAM_ARCHIVED" };
  }

  const canAccess = await can(userId, row.teamId, "payments.manage");
  if (!canAccess) return { success: false as const, error: "Sem permissão" };

  await db
    .update(payments)
    .set({
      status,
      proofRequestStatus: null,
      proofRequestStartedAt: null,
      updatedAt: new Date(),
      markedByUserId: userId,
    })
    .where(eq(payments.id, paymentId));

  revalidatePath(`/arena/events/${row.eventId}`);
  revalidatePath(`/arena/payments`);

  return { success: true as const };
}
