import { and, eq } from "drizzle-orm";
import { PAYMENT_STATUS } from "@/constants/payments";
import { matchReservations, matchSessions, payments } from "@/db/schema";
import type { CapacityExecutor } from "@/lib/event-capacity";
import {
  isReviewPaymentStatus,
  isTerminalPaymentStatus,
} from "@/lib/payment-status";

/** Called after locking the event for capacity, inside the RSVP transaction. */
export async function reserveEventPlace(
  tx: CapacityExecutor,
  matchSessionId: number,
  playerId: string,
  guestAccessToken?: string,
  confirmed = true,
): Promise<{
  reservationId: number;
  protectedPaymentStatus?: string;
  guestAccessToken?: string;
}> {
  const [payment] = await tx
    .select({ id: matchReservations.id, status: payments.status })
    .from(matchReservations)
    .innerJoin(payments, eq(payments.matchReservationId, matchReservations.id))
    .where(
      and(
        eq(matchReservations.matchSessionId, matchSessionId),
        eq(matchReservations.playerId, playerId),
      ),
    )
    .for("update");
  if (
    payment &&
    (isTerminalPaymentStatus(payment.status) ||
      isReviewPaymentStatus(payment.status))
  ) {
    // Rejoining must leave the linked payment, reservation and prior proof link intact.
    return {
      reservationId: payment.id,
      protectedPaymentStatus: payment.status,
    };
  }
  const fields = {
    // A waitlisted athlete owes nothing: a debt left from an earlier
    // confirmation stays closed until a place opens.
    status: !confirmed && payment ? "cancelled" : "reserved_unpaid",
    updatedAt: new Date(),
    ...(guestAccessToken ? { guestAccessToken } : {}),
  };
  const [reservation] = await tx
    .insert(matchReservations)
    .values({ matchSessionId, playerId, ...fields })
    .onConflictDoUpdate({
      target: [matchReservations.matchSessionId, matchReservations.playerId],
      set: fields,
    })
    .returning({ id: matchReservations.id });
  if (confirmed) {
    await recordReservationDebt(tx, matchSessionId, reservation.id);
  }
  return {
    reservationId: reservation.id,
    ...(guestAccessToken ? { guestAccessToken } : {}),
  };
}

async function recordReservationDebt(
  tx: CapacityExecutor,
  matchSessionId: number,
  reservationId: number,
) {
  const [event] = await tx
    .select({
      priceCents: matchSessions.priceCents,
      currency: matchSessions.currency,
    })
    .from(matchSessions)
    .where(eq(matchSessions.id, matchSessionId))
    .limit(1);
  if (!event?.priceCents || event.priceCents <= 0) return;

  await tx
    .insert(payments)
    .values({
      matchReservationId: reservationId,
      amountCents: event.priceCents,
      currency: event.currency,
      method: "unselected",
      status: PAYMENT_STATUS.PENDING,
    })
    .onConflictDoNothing({ target: payments.matchReservationId });
}

export async function releaseUnpaidReservation(
  tx: CapacityExecutor,
  eventId: number,
  userId: string,
) {
  const [reservation] = await tx
    .select({ id: matchReservations.id })
    .from(matchReservations)
    .where(
      and(
        eq(matchReservations.matchSessionId, eventId),
        eq(matchReservations.playerId, userId),
      ),
    )
    .limit(1)
    .for("update");
  if (!reservation) return;

  const [payment] = await tx
    .select({ status: payments.status })
    .from(payments)
    .where(eq(payments.matchReservationId, reservation.id))
    .for("update");
  if (
    payment &&
    (isTerminalPaymentStatus(payment.status) ||
      isReviewPaymentStatus(payment.status))
  )
    return;

  await tx
    .update(matchReservations)
    .set({ status: "cancelled", guestAccessToken: null, updatedAt: new Date() })
    .where(eq(matchReservations.id, reservation.id));
}
