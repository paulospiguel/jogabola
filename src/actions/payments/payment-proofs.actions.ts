"use server";

import { randomUUID } from "node:crypto";
import { and, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { PAYMENT_STATUS } from "@/constants/payments";
import { db } from "@/db/client";
import {
  proofRequestState,
  reviewGuard,
  reviewVersion,
} from "@/db/queries/payment-review";
import { lockTeamForWrite } from "@/db/queries/team-authz";
import {
  matchReservations,
  matchSessions,
  paymentProofs,
  payments,
  teamStaff,
  teams,
  user,
} from "@/db/schema";
import { withAction, withAuthAction } from "@/lib/action-helpers";
import { trackServerEvent } from "@/lib/analytics-server";
import { sendPaymentProofRequest } from "@/lib/email";
import { emailDate, emailMessages } from "@/lib/email-messages";
import { notifyPaymentValidationRequired } from "@/lib/notifications";
import {
  acceptsProofMimeType,
  detectProofExtension,
  MAX_PAYMENT_PROOF_BYTES,
} from "@/lib/payment-proof-file";
import { PROOF_PAYMENT_STATUSES, supportsProof } from "@/lib/payment-review";
import { isTerminalPaymentStatus } from "@/lib/payment-status";
import { canActOnReservation } from "@/lib/reservation-access";
import { deletePrivateProof, uploadPrivateProof } from "@/lib/s3";
import { classifyErrorSafely } from "@/lib/safe-error";
import { can } from "@/lib/team-authz";
import {
  paymentReviewSchema,
  submitPaymentProofSchema,
} from "@/schemas/payments.schema";

async function loadReservationTeam(matchReservationId: number) {
  const [row] = await db
    .select({ id: teams.id, archivedAt: teams.archivedAt })
    .from(matchReservations)
    .innerJoin(
      matchSessions,
      eq(matchSessions.id, matchReservations.matchSessionId),
    )
    .innerJoin(teams, eq(teams.id, matchSessions.teamId))
    .where(
      and(
        eq(matchReservations.id, matchReservationId),
        ne(matchReservations.status, "cancelled"),
      ),
    )
    .limit(1);
  return row;
}

export const submitPaymentProof = withAction(
  submitPaymentProofSchema,
  async ({ file, paymentId, notes }) => {
    const payment = await db.query.payments.findFirst({
      columns: { matchReservationId: true, method: true, status: true },
      where: eq(payments.id, paymentId),
    });
    if (!payment) {
      return { success: false, error: { code: "PAYMENT_NOT_FOUND" } };
    }
    if (!(await canActOnReservation(payment.matchReservationId))) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (isTerminalPaymentStatus(payment.status)) {
      return { success: false, error: { code: "PAYMENT_ALREADY_FINALIZED" } };
    }
    if (!supportsProof(payment.method, payment.status)) {
      return { success: false, error: { code: "PAYMENT_PROOF_NOT_ALLOWED" } };
    }

    const team = await loadReservationTeam(payment.matchReservationId);
    if (!team) return { success: false, error: { code: "FORBIDDEN" } };
    if (team.archivedAt) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    if (file.size === 0) {
      return { success: false, error: { code: "INVALID_FILE_TYPE" } };
    }
    if (file.size > MAX_PAYMENT_PROOF_BYTES) {
      return { success: false, error: { code: "FILE_TOO_LARGE" } };
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const extension = detectProofExtension(bytes);
    if (!extension || !acceptsProofMimeType(file.type, extension)) {
      return { success: false, error: { code: "INVALID_FILE_TYPE" } };
    }

    const key = `payment-proofs/${paymentId}/${randomUUID()}.${extension}`;
    try {
      await uploadPrivateProof(key, extension, bytes);
    } catch (error) {
      console.error("payments:proof upload failed", classifyErrorSafely(error));
      return { success: false, error: { code: "PROOF_UPLOAD_FAILED" } };
    }

    const proof = await db
      .transaction(async tx => {
        await lockTeamForWrite(tx, team.id);
        const [eligible] = await tx
          .select({ id: matchReservations.id })
          .from(matchReservations)
          .innerJoin(
            matchSessions,
            eq(matchSessions.id, matchReservations.matchSessionId),
          )
          .innerJoin(teams, eq(teams.id, matchSessions.teamId))
          .where(
            and(
              eq(matchReservations.id, payment.matchReservationId),
              ne(matchReservations.status, "cancelled"),
              isNull(teams.archivedAt),
            ),
          )
          .for("no key update", { of: matchReservations });

        if (!eligible) return null;
        const updatedPayment = await tx
          .update(payments)
          .set({
            status: PAYMENT_STATUS.PAID_UNVERIFIED,
            proofRequestStatus: null,
            proofRequestStartedAt: null,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(payments.id, paymentId),
              eq(payments.method, payment.method),
              inArray(payments.status, PROOF_PAYMENT_STATUSES),
            ),
          )
          .returning({ id: payments.id });

        if (!updatedPayment.length) return null;
        const [saved] = await tx
          .insert(paymentProofs)
          .values({ paymentId, fileUrl: key, notes })
          .returning({ id: paymentProofs.id });
        return saved;
      })
      .catch(error => {
        console.error(
          "payments:proof persistence failed",
          classifyErrorSafely(error),
        );
        return undefined;
      });
    if (proof === undefined) {
      return { success: false, error: { code: "PROOF_UPLOAD_FAILED" } };
    }
    if (!proof) {
      try {
        await deletePrivateProof(key);
      } catch (error) {
        console.error(
          "payments:proof cleanup failed",
          classifyErrorSafely(error),
        );
      }
      return { success: false, error: { code: "PAYMENT_ALREADY_FINALIZED" } };
    }

    // Notify team manager that proof needs validation
    try {
      const [paymentRow] = await db
        .select({
          ownerId: teams.ownerId,
          teamId: teams.id,
          athleteId: matchReservations.playerId,
          athleteName: user.name,
          eventTitle: matchSessions.title,
          eventId: matchSessions.id,
          eventSlug: matchSessions.slug,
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
        .innerJoin(teams, eq(teams.id, matchSessions.teamId))
        .innerJoin(user, eq(user.id, matchReservations.playerId))
        .where(eq(payments.id, paymentId))
        .limit(1);

      if (paymentRow) {
        // Owner plus every staff member allowed to manage payments.
        const paymentStaff = await db
          .select({ userId: teamStaff.userId })
          .from(teamStaff)
          .where(
            and(
              eq(teamStaff.teamId, paymentRow.teamId),
              sql`${teamStaff.permissions} @> ARRAY['payments.manage']::text[]`,
            ),
          );
        const managerIds = new Set([
          ...(paymentRow.ownerId ? [paymentRow.ownerId] : []),
          ...paymentStaff.map(row => row.userId),
        ]);
        await Promise.all(
          Array.from(managerIds, managerId =>
            notifyPaymentValidationRequired({
              managerId,
              athleteName: paymentRow.athleteName ?? "Atleta",
              eventTitle: paymentRow.eventTitle,
              paymentId: paymentId,
              eventId: paymentRow.eventId,
            }),
          ),
        );
        await trackServerEvent(paymentRow.athleteId, "payment_submitted", {
          payment_id: paymentId,
          event_id: paymentRow.eventId,
        });
      }
    } catch (error) {
      console.error(
        "payments:submitPaymentProof notification failed",
        classifyErrorSafely(error),
      );
      // Non-blocking: notification failure should not break payment flow
    }

    return { success: true, data: proof };
  },
);

export const requestPaymentProof = withAuthAction(
  paymentReviewSchema.extend({ confirmResend: z.boolean().optional() }),
  async (currentUser, { paymentId, version, reviewerId, confirmResend }) => {
    if (currentUser.id !== reviewerId)
      return { success: false, error: { code: "FORBIDDEN" } };
    const [paymentRow] = await db
      .select({
        id: payments.id,
        amountCents: payments.amountCents,
        currency: payments.currency,
        teamId: matchSessions.teamId,
        archivedAt: teams.archivedAt,
        eventId: matchSessions.id,
        eventRef: matchSessions.shareToken,
        rosterOnly: matchSessions.rosterOnly,
        eventTitle: matchSessions.title,
        eventStartsAt: matchSessions.startsAt,
        playerName: user.name,
        playerEmail: user.email,
        playerLocale: user.locale,
        playerEmailVerified: user.emailVerified,
        guestSessionExpiresAt: matchReservations.guestAccessExpiresAt,
        requestStatus: proofRequestState,
        version: reviewVersion,
        status: payments.status,
        method: payments.method,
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
      .innerJoin(teams, eq(teams.id, matchSessions.teamId))
      .innerJoin(user, eq(matchReservations.playerId, user.id))
      .where(eq(payments.id, paymentId))
      .limit(1);

    if (!paymentRow) {
      return { success: false, error: { code: "PAYMENT_NOT_FOUND" } };
    }

    if (paymentRow.archivedAt != null) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    const canAccessTeam = await can(
      currentUser.id,
      paymentRow.teamId,
      "payments.manage",
    );
    if (!canAccessTeam) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }

    if (
      paymentRow.version !== version ||
      !supportsProof(paymentRow.method, paymentRow.status) ||
      paymentRow.requestStatus === "sending" ||
      (paymentRow.requestStatus !== null && !confirmResend)
    )
      return { success: false, error: { code: "PAYMENT_CHANGED" } };

    // Claim this exact version before contacting the provider. The row version
    // changes immediately, so another tab cannot send the same request.
    const [claimed] = await db.transaction(async tx => {
      await lockTeamForWrite(tx, paymentRow.teamId);
      return tx
        .update(payments)
        .set({
          proofRequestStatus: "sending",
          proofRequestStartedAt: sql`now()`,
        })
        .where(
          reviewGuard(
            paymentId,
            paymentRow.teamId,
            currentUser.id,
            version,
            true,
          ),
        )
        .returning({ revision: sql<string>`xmin::text` });
    });
    if (!claimed) return { success: false, error: { code: "PAYMENT_CHANGED" } };

    const { locale } = emailMessages(paymentRow.playerLocale);
    const emailResult = await sendPaymentProofRequest(
      paymentRow.playerEmail,
      {
        name: paymentRow.playerName,
        eventTitle: paymentRow.eventTitle,
        eventDate: emailDate(paymentRow.eventStartsAt, locale, {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }),
        eventTime: emailDate(paymentRow.eventStartsAt, locale, {
          hour: "2-digit",
          minute: "2-digit",
        }),
        amountCents: paymentRow.amountCents,
        currency: paymentRow.currency,
        eventRef: paymentRow.eventRef,
        isGuest: Boolean(
          paymentRow.guestSessionExpiresAt || !paymentRow.playerEmailVerified,
        ),
        rosterOnly: paymentRow.rosterOnly,
        paymentId: paymentRow.id,
      },
      locale,
    ).catch(() => ({ success: false }));

    // A replacement proof or decision supersedes this attempt.
    const [closed] = await db
      .update(payments)
      .set({ proofRequestStatus: emailResult.success ? "sent" : "unknown" })
      .where(
        and(eq(payments.id, paymentId), sql`xmin::text=${claimed.revision}`),
      )
      .returning({ id: payments.id });
    if (!closed) return { success: false, error: { code: "PAYMENT_CHANGED" } };
    if (!emailResult.success)
      return { success: false, error: { code: "EMAIL_SEND_FAILED" } };
    return { success: true, data: { sent: true } };
  },
);
