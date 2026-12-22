import { and, eq } from "drizzle-orm";
import { matchReservations, payments } from "@/db/schema";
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
    status: "reserved_unpaid",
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
  return {
    reservationId: reservation.id,
    ...(guestAccessToken ? { guestAccessToken } : {}),
  };
}
