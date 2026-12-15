"use server";

import { and, eq, notInArray } from "drizzle-orm";
import { PAYMENT_STATUS } from "@/constants/payments";
import { db } from "@/db/client";
import {
  matchReservations,
  matchSessions,
  paymentPrechecks,
  paymentProofs,
  payments,
  teams,
} from "@/db/schema";
import { withAction } from "@/lib/action-helpers";
import {
  isTerminalPaymentStatus,
  TERMINAL_PAYMENT_STATUSES,
} from "@/lib/payment-status";
import { canActOnReservation } from "@/lib/reservation-access";
import { verifyPaymentProofSchema } from "@/schemas/payments.schema";

export const verifyPaymentProof = withAction(
  verifyPaymentProofSchema,
  async ({ guestAccessToken, paymentProofId }) => {
    const [proof] = await db
      .select()
      .from(paymentProofs)
      .where(eq(paymentProofs.id, paymentProofId))
      .limit(1);

    if (!proof) {
      return { success: false, error: { code: "PAYMENT_PROOF_NOT_FOUND" } };
    }

    const payment = await db.query.payments.findFirst({
      columns: { matchReservationId: true, status: true },
      where: eq(payments.id, proof.paymentId),
    });
    if (!payment) {
      return { success: false, error: { code: "PAYMENT_NOT_FOUND" } };
    }
    if (
      !(await canActOnReservation(payment.matchReservationId, guestAccessToken))
    ) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (isTerminalPaymentStatus(payment.status)) {
      return { success: false, error: { code: "PAYMENT_ALREADY_FINALIZED" } };
    }

    const [sessionRow] = await db
      .select({ archivedAt: teams.archivedAt })
      .from(matchReservations)
      .innerJoin(
        matchSessions,
        eq(matchSessions.id, matchReservations.matchSessionId),
      )
      .innerJoin(teams, eq(teams.id, matchSessions.teamId))
      .where(eq(matchReservations.id, payment.matchReservationId))
      .limit(1);

    if (sessionRow?.archivedAt != null) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    // Security (AI Club OS Invariant 2): client-supplied AI hints must never be
    // persisted as AI verification evidence or auto-approve a payment.
    const sanitizedCheck = {
      decision: "needs_review" as const,
      confidence: 0,
      riskFlags: ["unverified_client_hint"],
    };

    const updated = await db
      .update(payments)
      .set({ status: PAYMENT_STATUS.REVIEW_REQUIRED, updatedAt: new Date() })
      .where(
        and(
          eq(payments.id, proof.paymentId),
          notInArray(payments.status, [...TERMINAL_PAYMENT_STATUSES]),
        ),
      )
      .returning({ id: payments.id });

    if (updated.length === 0) {
      return { success: false, error: { code: "PAYMENT_ALREADY_FINALIZED" } };
    }

    const [precheck] = await db
      .insert(paymentPrechecks)
      .values({
        paymentProofId,
        decision: sanitizedCheck.decision,
        confidence: sanitizedCheck.confidence,
        extractedAmount: null,
        extractedDate: null,
        extractedRecipient: null,
        riskFlags: sanitizedCheck.riskFlags,
        rawCheck: sanitizedCheck,
      })
      .returning();

    return { success: true, data: precheck };
  },
);
