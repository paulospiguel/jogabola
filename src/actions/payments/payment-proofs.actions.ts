"use server";

import { randomUUID } from "node:crypto";
import { and, eq, notInArray, sql } from "drizzle-orm";
import { headers } from "next/headers";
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
import { auth } from "@/lib/auth";
import { sendPaymentProofRequest } from "@/lib/email";
import { notifyPaymentValidationRequired } from "@/lib/notifications";
import { paymentProofUrl } from "@/lib/payment-proof-url";
import { supportsProof } from "@/lib/payment-review";
import {
  isTerminalPaymentStatus,
  TERMINAL_PAYMENT_STATUSES,
} from "@/lib/payment-status";
import { canActOnReservation } from "@/lib/reservation-access";
import { getPresignedUploadUrl, getR2PublicUrl } from "@/lib/s3";
import { classifyErrorSafely } from "@/lib/safe-error";
import { can } from "@/lib/team-authz";
import {
  paymentReviewSchema,
  requestPresignedUrlSchema,
  submitPaymentProofSchema,
} from "@/schemas/payments.schema";

async function isReservationTeamArchived(
  matchReservationId: number,
): Promise<boolean> {
  const [row] = await db
    .select({ archivedAt: teams.archivedAt })
    .from(matchReservations)
    .innerJoin(
      matchSessions,
      eq(matchSessions.id, matchReservations.matchSessionId),
    )
    .innerJoin(teams, eq(teams.id, matchSessions.teamId))
    .where(eq(matchReservations.id, matchReservationId))
    .limit(1);
  return row?.archivedAt != null;
}

export const submitPaymentProof = withAction(
  submitPaymentProofSchema,
  async data => {
    const payment = await db.query.payments.findFirst({
      columns: { matchReservationId: true, status: true },
      where: eq(payments.id, data.paymentId),
    });
    if (!payment) {
      return { success: false, error: { code: "PAYMENT_NOT_FOUND" } };
    }
    if (
      !(await canActOnReservation(
        payment.matchReservationId,
        data.guestAccessToken,
      ))
    ) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (isTerminalPaymentStatus(payment.status)) {
      return { success: false, error: { code: "PAYMENT_ALREADY_FINALIZED" } };
    }
    if (await isReservationTeamArchived(payment.matchReservationId)) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    if (!paymentProofUrl(data.fileUrl, data.paymentId))
      return { success: false, error: { code: "INVALID_PROOF_URL" } };
    const { guestAccessToken: _, ...proofData } = data;
    const proof = await db.transaction(async tx => {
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
            eq(payments.id, data.paymentId),
            notInArray(payments.status, [...TERMINAL_PAYMENT_STATUSES]),
          ),
        )
        .returning({ id: payments.id });

      if (!updatedPayment.length) return null;
      const [saved] = await tx
        .insert(paymentProofs)
        .values(proofData)
        .returning();
      return saved;
    });
    if (!proof)
      return { success: false, error: { code: "PAYMENT_ALREADY_FINALIZED" } };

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
        .where(eq(payments.id, data.paymentId))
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
              paymentId: data.paymentId,
              eventId: paymentRow.eventId,
            }),
          ),
        );
        await trackServerEvent(paymentRow.athleteId, "payment_submitted", {
          payment_id: data.paymentId,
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

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
]);

const MAX_SIZE_BYTES = 2 * 1024 * 1024;

const EXTENSION_BY_CONTENT_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "application/pdf": "pdf",
};

function normalizeContentType(contentType: string) {
  const normalized = contentType.trim().toLowerCase();
  return normalized === "image/jpg" ? "image/jpeg" : normalized;
}

export const requestPresignedUrl = withAction(
  requestPresignedUrlSchema,
  async data => {
    const { guestAccessToken, paymentId, sizeBytes } = data;
    const contentType = normalizeContentType(data.contentType);

    if (!ALLOWED_TYPES.has(contentType)) {
      return {
        success: false,
        error: {
          code: "INVALID_FILE_TYPE",
          message:
            "Tipo de ficheiro não permitido. Usa JPEG, PNG, WebP, HEIC ou HEIF.",
        },
      };
    }

    if (sizeBytes > MAX_SIZE_BYTES) {
      return {
        success: false,
        error: {
          code: "FILE_TOO_LARGE",
          message: "Ficheiro demasiado grande. Máximo 2 MB.",
        },
      };
    }

    const paymentRow = await db.query.payments.findFirst({
      columns: { id: true, matchReservationId: true, status: true },
      where: eq(payments.id, paymentId),
    });

    if (!paymentRow) {
      return {
        success: false,
        error: {
          code: "PAYMENT_NOT_FOUND",
          message: "Pagamento não encontrado.",
        },
      };
    }

    if (
      !(await canActOnReservation(
        paymentRow.matchReservationId,
        guestAccessToken,
      ))
    ) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (isTerminalPaymentStatus(paymentRow.status)) {
      return { success: false, error: { code: "PAYMENT_ALREADY_FINALIZED" } };
    }
    if (await isReservationTeamArchived(paymentRow.matchReservationId)) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    // Auth check: guests are allowed
    const session = await auth.api.getSession({ headers: await headers() });
    const uploaderLabel = session?.user?.id ? "user" : "guest";

    const ext = EXTENSION_BY_CONTENT_TYPE[contentType] ?? "jpg";
    const key = `payment-proofs/${paymentId}/${uploaderLabel}-${randomUUID()}.${ext}`;

    try {
      const uploadUrl = await getPresignedUploadUrl(key, contentType);
      const publicUrl = getR2PublicUrl(key);

      return {
        success: true,
        data: {
          uploadUrl,
          publicUrl,
          key,
          headers: { "Content-Type": contentType },
        },
      };
    } catch (err) {
      console.error("[requestPresignedUrl]", err);
      return {
        success: false,
        error: {
          code: "PRESIGNED_URL_ERROR",
          message: "Erro ao gerar URL de upload.",
        },
      };
    }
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
        eventTitle: matchSessions.title,
        eventStartsAt: matchSessions.startsAt,
        playerName: user.name,
        playerEmail: user.email,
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

    const emailResult = await sendPaymentProofRequest(paymentRow.playerEmail, {
      name: paymentRow.playerName,
      eventTitle: paymentRow.eventTitle,
      eventDate: paymentRow.eventStartsAt.toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
      eventTime: paymentRow.eventStartsAt.toLocaleTimeString("pt-PT", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      amountCents: paymentRow.amountCents,
      currency: paymentRow.currency,
      eventId: paymentRow.eventId,
      paymentId: paymentRow.id,
    }).catch(() => ({ success: false }));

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
