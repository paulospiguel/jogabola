import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db/client";
import { matchReservations } from "@/db/schema";
import { getAuthUser } from "@/lib/action-helpers";

const GUEST_ACCESS_SECONDS = 30 * 24 * 60 * 60;

function cookieName(eventId: number) {
  return `jogabola-guest-${eventId}`;
}

export function newGuestAccess() {
  return {
    guestAccessToken: crypto.randomUUID(),
    guestAccessExpiresAt: new Date(Date.now() + GUEST_ACCESS_SECONDS * 1000),
  };
}

export async function setGuestAccessCookie(eventId: number, token: string) {
  (await cookies()).set(cookieName(eventId), token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: GUEST_ACCESS_SECONDS,
  });
}

export async function findGuestReservation(eventId: number) {
  const token = (await cookies()).get(cookieName(eventId))?.value;
  if (!token) return null;

  return (
    (await db.query.matchReservations.findFirst({
      columns: { id: true, playerId: true },
      where: and(
        eq(matchReservations.matchSessionId, eventId),
        eq(matchReservations.guestAccessToken, token),
        gt(matchReservations.guestAccessExpiresAt, new Date()),
      ),
    })) ?? null
  );
}

export async function canActOnReservation(
  matchReservationId: number,
): Promise<boolean> {
  const reservation = await db.query.matchReservations.findFirst({
    columns: { playerId: true, matchSessionId: true },
    where: eq(matchReservations.id, matchReservationId),
  });
  if (!reservation) return false;

  const user = await getAuthUser();
  if (user) return user.id === reservation.playerId;

  return (
    (await findGuestReservation(reservation.matchSessionId))?.id ===
    matchReservationId
  );
}
