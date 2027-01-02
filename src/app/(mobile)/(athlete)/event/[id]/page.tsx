import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getUserEventAttendanceStatus } from "@/actions/attendance.actions";
import { getEvent } from "@/actions/match-sessions.actions";
import { db } from "@/db/client";
import { queryEventOrganizerByTeamId } from "@/db/queries/events";
import { attendance, matchReservations } from "@/db/schema";
import { isChatRealtimeConfigured } from "@/lib/ably";
import { getCachedSession } from "@/lib/get-session";
import { findGuestReservation } from "@/lib/reservation-access";
import { AthleteEventDetail } from "./_components/athlete-event-detail";

interface Params {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ manage?: string; openPayment?: string }>;
}

function findPaidReservation(
  event: { id: number; priceCents: number },
  userId: string,
) {
  if (!userId || event.priceCents <= 0) return null;
  return db.query.matchReservations.findFirst({
    columns: { id: true },
    where: and(
      eq(matchReservations.matchSessionId, event.id),
      eq(matchReservations.playerId, userId),
    ),
  });
}

/** Works for signed-in athletes and for guests holding a reservation. */
async function findPersonalStatus(
  eventId: number,
  userId: string,
  guest: Awaited<ReturnType<typeof findGuestReservation>>,
) {
  if (userId) return getUserEventAttendanceStatus(eventId, userId);
  if (!guest) return null;
  const row = await db.query.attendance.findFirst({
    columns: { status: true },
    where: and(
      eq(attendance.matchSessionId, eventId),
      eq(attendance.playerId, guest.playerId),
    ),
  });
  return row?.status ?? null;
}

export default async function AthleteEventPage({
  params,
  searchParams,
}: Params) {
  const { id } = await params;
  // id can be slug or numeric id
  const eventIdOrSlug = id;

  const [session, eventResult] = await Promise.all([
    getCachedSession(),
    getEvent(eventIdOrSlug),
  ]);

  const userId = session?.user?.id ?? "";
  const userName = session?.user?.name ?? "";
  const event = eventResult.success ? eventResult.data : null;

  if (!event) {
    notFound();
  }

  const guest = userId ? null : await findGuestReservation(event.id);
  const [personalStatus, organizer, reservation, query] = await Promise.all([
    findPersonalStatus(event.id, userId, guest),
    queryEventOrganizerByTeamId(event.teamId),
    findPaidReservation(event, userId),
    searchParams,
  ]);

  return (
    <AthleteEventDetail
      key={`${event.id}:${userId}`}
      initialManageGuest={!userId && !guest && query.manage === "1"}
      initialGuest={!!guest}
      initialOpenPayment={query.openPayment === "1"}
      initialReservationId={
        personalStatus === "confirmed"
          ? (reservation?.id ?? guest?.id)
          : undefined
      }
      event={event}
      teamName={organizer?.teamName}
      organizer={organizer}
      userId={userId}
      userName={userName}
      initialMyStatus={personalStatus}
      realtimeEnabled={isChatRealtimeConfigured()}
    />
  );
}
