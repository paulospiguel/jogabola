import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import {
  matchReservations,
  matchSessions,
  paymentProofs,
  payments,
} from "@/db/schema";
import { getAuthUser } from "@/lib/action-helpers";
import { isExpiredProof } from "@/lib/payment-proof-file";
import { paymentProofReference } from "@/lib/payment-proof-url";
import { canActOnReservation } from "@/lib/reservation-access";
import { getPrivateProofDownloadUrl } from "@/lib/s3";
import { classifyErrorSafely } from "@/lib/safe-error";
import { can } from "@/lib/team-authz";

const downloadHeaders = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};

function notFound() {
  return new Response(null, { status: 404, headers: downloadHeaders });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ proofId: string }> },
) {
  const parsed = z.coerce
    .number()
    .int()
    .positive()
    .safeParse((await params).proofId);
  if (!parsed.success) return notFound();

  const [proof] = await db
    .select({
      createdAt: paymentProofs.createdAt,
      fileUrl: paymentProofs.fileUrl,
      paymentId: paymentProofs.paymentId,
      playerId: matchReservations.playerId,
      reservationId: matchReservations.id,
      teamId: matchSessions.teamId,
    })
    .from(paymentProofs)
    .innerJoin(payments, eq(payments.id, paymentProofs.paymentId))
    .innerJoin(
      matchReservations,
      eq(matchReservations.id, payments.matchReservationId),
    )
    .innerJoin(
      matchSessions,
      eq(matchSessions.id, matchReservations.matchSessionId),
    )
    .where(
      and(
        eq(paymentProofs.id, parsed.data),
        ne(matchReservations.status, "cancelled"),
      ),
    )
    .limit(1);
  if (!proof || isExpiredProof(proof.createdAt)) return notFound();

  const viewer = await getAuthUser();
  const authorized = viewer
    ? viewer.id === proof.playerId ||
      (await can(viewer.id, proof.teamId, "payments.manage")) ||
      (await canActOnReservation(proof.reservationId))
    : await canActOnReservation(proof.reservationId);
  if (!authorized) return notFound();

  const reference = paymentProofReference(proof.fileUrl, proof.paymentId);
  if (!reference) return notFound();

  try {
    const location = await getPrivateProofDownloadUrl(reference.key);
    return new Response(null, {
      status: 307,
      headers: { ...downloadHeaders, Location: location },
    });
  } catch (error) {
    console.error("payments:proof link failed", classifyErrorSafely(error));
    return new Response(null, { status: 503, headers: downloadHeaders });
  }
}
