import { and, eq } from "drizzle-orm";
import { notFound, unstable_rethrow } from "next/navigation";
import { getUserEventAttendanceStatus } from "@/actions/attendance.actions";
import { getEvent } from "@/actions/match-sessions.actions";
import { db } from "@/db/client";
import { queryEventOrganizerByTeamId } from "@/db/queries/events";
import { matchReservations } from "@/db/schema";
import { isChatRealtimeConfigured } from "@/lib/ably";
import { getCachedSession } from "@/lib/get-session";
import { AthleteEventDetail } from "./_components/athlete-event-detail";

interface Params {
  params: Promise<{ id: string }>;
}

export default async function AthleteEventPage({ params }: Params) {
  const { id } = await params;
  // id can be slug or numeric id
  const eventIdOrSlug = id;

  try {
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

    const [myStatus, organizer, reservation] = await Promise.all([
      userId ? getUserEventAttendanceStatus(event.id, userId) : null,
      queryEventOrganizerByTeamId(event.teamId),
      userId && event.priceCents > 0
        ? db.query.matchReservations.findFirst({
            columns: { id: true },
            where: and(
              eq(matchReservations.matchSessionId, event.id),
              eq(matchReservations.playerId, userId),
            ),
          })
        : null,
    ]);

    return (
      <AthleteEventDetail
        key={`${event.id}:${userId}`}
        initialReservationId={
          myStatus === "confirmed" ? reservation?.id : undefined
        }
        event={event}
        teamName={organizer?.teamName}
        organizer={organizer}
        userId={userId}
        userName={userName}
        initialMyStatus={myStatus}
        realtimeEnabled={isChatRealtimeConfigured()}
      />
    );
  } catch (error) {
    unstable_rethrow(error);
    notFound();
  }
}
