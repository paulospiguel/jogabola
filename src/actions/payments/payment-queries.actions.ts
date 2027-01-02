"use server";

import { and, desc, eq, ne } from "drizzle-orm";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { db } from "@/db/client";
import {
  latestProofId,
  proofRequestState,
  reviewVersion,
} from "@/db/queries/payment-review";
import {
  matchReservations,
  matchSessions,
  paymentProofs,
  payments,
  teamPaymentSettings,
  teams,
  user,
} from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import { auth } from "@/lib/auth";
import { paymentProofPath } from "@/lib/payment-proof-url";
import { reviewDestination, supportsProof } from "@/lib/payment-review";
import {
  isReviewPaymentStatus,
  isTerminalPaymentStatus,
  toUiPaymentStatus,
} from "@/lib/payment-status";
import {
  canActOnReservation,
  findGuestReservation,
} from "@/lib/reservation-access";
import { classifyErrorSafely } from "@/lib/safe-error";
import { can, canViewTeam } from "@/lib/team-authz";

export const getTeamPayments = withAuthAction(
  z.object({ teamId: z.number() }),
  async (currentUser, { teamId }) => {
    const canAccessTeam = await canViewTeam(currentUser.id, teamId);
    if (!canAccessTeam) {
      return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    }

    // Data minimisation: the owner and staff with `payments.manage` see the
    // whole team's payments; any other roster member only sees their own,
    // never teammates' names or emails.
    const canManage = await can(currentUser.id, teamId, "payments.manage");

    const rawPayments = await db
      .select({
        id: payments.id,
        version: reviewVersion,
        proofRequestStatus: proofRequestState,
        ...(canManage
          ? {
              settings: {
                mbwayEnabled: teamPaymentSettings.mbwayEnabled,
                mbwayPhone: teamPaymentSettings.mbwayPhone,
                mbwayName: teamPaymentSettings.mbwayName,
                transferEnabled: teamPaymentSettings.transferEnabled,
                transferIban: teamPaymentSettings.transferIban,
                transferName: teamPaymentSettings.transferName,
                payoutReconfigureRequiredAt:
                  teamPaymentSettings.payoutReconfigureRequiredAt,
              },
            }
          : {}),
        currency: payments.currency,
        startsAt: matchSessions.startsAt,
        transferRequiresProof: matchSessions.transferRequiresProof,
        amountCents: payments.amountCents,
        method: payments.method,
        status: payments.status,
        createdAt: payments.createdAt,
        proofUrl: paymentProofs.fileUrl,
        proofId: paymentProofs.id,
        proofCreatedAt: paymentProofs.createdAt,
        playerId: user.id,
        playerName: user.name,
        playerImage: user.image,
        playerVerified: user.emailVerified,
        playerCreatedAt: user.createdAt,
        matchId: matchSessions.id,
        matchTitle: matchSessions.title,
        matchStatus: matchSessions.status,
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
      .innerJoin(user, eq(matchReservations.playerId, user.id))
      .leftJoin(paymentProofs, eq(paymentProofs.id, latestProofId))
      .leftJoin(
        teamPaymentSettings,
        eq(teamPaymentSettings.teamId, matchSessions.teamId),
      )
      .where(
        and(
          eq(matchSessions.teamId, teamId),
          ne(matchReservations.status, "cancelled"),
          canManage
            ? undefined
            : eq(matchReservations.playerId, currentUser.id),
        ),
      )
      .orderBy(desc(payments.createdAt), desc(payments.id));

    const visiblePayments = rawPayments.filter(
      payment =>
        !["cancelled", "canceled"].includes(payment.matchStatus) ||
        isTerminalPaymentStatus(payment.status) ||
        isReviewPaymentStatus(payment.status),
    );
    const t = await getTranslations("callupWorkflow");
    const formattedPayments = visiblePayments.map(p => {
      const proofUrl = paymentProofPath(
        p.proofId,
        p.proofCreatedAt,
        p.proofUrl,
        p.id,
      );
      return {
        id: `PAY-${p.id}`,
        version: p.version,
        ...(canManage
          ? {
              reviewerId: currentUser.id,
              destination: reviewDestination(p.method, p.settings ?? null),
              proofRequestStatus: p.proofRequestStatus,
            }
          : {}),
        canSubmitProof:
          p.playerId === currentUser.id && supportsProof(p.method, p.status),
        currency: p.currency,
        amountCents: p.amountCents,
        transferRequiresProof: p.transferRequiresProof,
        amount: `€${(p.amountCents / 100).toFixed(2).replace(".", ",")}`,
        method: p.method,
        status: toUiPaymentStatus(p.status),
        date: p.createdAt?.toISOString() ?? "",
        proofUrl,
        unavailableProof: Boolean(p.proofUrl && !proofUrl),
        player: {
          id: p.playerId,
          name: p.playerName || t("unnamedAthlete"),
          image: p.playerImage,
          isVerified: p.playerVerified ?? false,
          createdAt: p.playerCreatedAt
            ? p.playerCreatedAt.toISOString()
            : new Date().toISOString(),
        },
        event: {
          id: p.matchId,
          startsAt: p.startsAt.toISOString(),
          title: p.matchTitle,
          status: p.matchStatus,
        },
      };
    });

    return { success: true, data: formattedPayments };
  },
);

export async function getPaymentById(paymentId: number): Promise<
  | {
      success: true;
      data: {
        id: number;
        status: string;
        method: string;
        amountCents: number;
        currency: string;
        canSubmitProof: boolean;
        payerName: string | null;
        teamName: string;
        eventTitle: string;
        eventId: number;
        eventSlug: string | null;
        transferRequiresProof: boolean;
      };
    }
  | { success: false; error: string }
> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    const [row] = await db
      .select({
        id: payments.id,
        status: payments.status,
        method: payments.method,
        amountCents: payments.amountCents,
        currency: payments.currency,
        payerName: user.name,
        payerId: matchReservations.playerId,
        matchReservationId: payments.matchReservationId,
        teamId: teams.id,
        teamName: teams.name,
        archivedAt: teams.archivedAt,
        eventTitle: matchSessions.title,
        eventId: matchSessions.id,
        eventSlug: matchSessions.shareToken,
        transferRequiresProof: matchSessions.transferRequiresProof,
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
      .leftJoin(user, eq(user.id, matchReservations.playerId))
      .where(eq(payments.id, paymentId))
      .limit(1);

    if (!row) {
      return {
        success: false,
        error: session?.user?.id ? "PAYMENT_NOT_FOUND" : "UNAUTHORIZED",
      };
    }

    const isPayer =
      session?.user?.id === row.payerId ||
      (!session?.user?.id &&
        (await canActOnReservation(row.matchReservationId)));
    if (
      !isPayer &&
      (!session?.user?.id ||
        !(await can(session.user.id, row.teamId, "payments.manage")))
    ) {
      return {
        success: false,
        error: session?.user?.id ? "FORBIDDEN" : "UNAUTHORIZED",
      };
    }

    return {
      success: true,
      data: {
        id: row.id,
        canSubmitProof:
          isPayer && !row.archivedAt && supportsProof(row.method, row.status),
        status: row.status,
        method: row.method,
        amountCents: row.amountCents,
        currency: row.currency,
        payerName: row.payerName,
        teamName: row.teamName,
        eventTitle: row.eventTitle,
        eventId: row.eventId,
        eventSlug: row.eventSlug,
        transferRequiresProof: row.transferRequiresProof,
      },
    };
  } catch (error) {
    console.error("payments:getPaymentById failed", classifyErrorSafely(error));
    return { success: false, error: "PAYMENT_LOAD_FAILED" };
  }
}

export async function getMyPaymentForEvent(eventId: number): Promise<
  | {
      success: true;
      data: {
        id: number;
        amountCents: number;
        currency: string;
        method: string;
        status: string;
        createdAt: Date | null;
        updatedAt: Date | null;
        proofUrl: string | null;
      } | null;
    }
  | { success: false; error: string }
> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    const guest = !session?.user?.id
      ? await findGuestReservation(eventId)
      : null;
    const userId = session?.user?.id ?? guest?.playerId;
    if (!userId) return { success: false, error: "UNAUTHORIZED" };

    const [row] = await db
      .select({
        id: payments.id,
        amountCents: payments.amountCents,
        currency: payments.currency,
        method: payments.method,
        status: payments.status,
        createdAt: payments.createdAt,
        updatedAt: payments.updatedAt,
        proofUrl: paymentProofs.fileUrl,
        proofId: paymentProofs.id,
        proofCreatedAt: paymentProofs.createdAt,
      })
      .from(payments)
      .innerJoin(
        matchReservations,
        eq(payments.matchReservationId, matchReservations.id),
      )
      .leftJoin(paymentProofs, eq(paymentProofs.paymentId, payments.id))
      .where(
        and(
          eq(matchReservations.matchSessionId, eventId),
          eq(matchReservations.playerId, userId),
          ne(matchReservations.status, "cancelled"),
        ),
      )
      .orderBy(desc(paymentProofs.createdAt), desc(paymentProofs.id))
      .limit(1);

    if (!row) return { success: true, data: null };
    const { proofId, proofCreatedAt, proofUrl, ...payment } = row;
    return {
      success: true,
      data: {
        ...payment,
        proofUrl:
          paymentProofPath(proofId, proofCreatedAt, proofUrl, row.id) ?? null,
      },
    };
  } catch (error) {
    console.error(
      "payments:getMyPaymentForEvent failed",
      classifyErrorSafely(error),
    );
    return { success: false, error: "PAYMENT_LOAD_FAILED" };
  }
}
