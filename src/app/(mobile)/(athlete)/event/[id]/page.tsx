import { notFound, unstable_rethrow } from "next/navigation";
import { getUserEventAttendanceStatus } from "@/actions/attendance.actions";
import { getEvent } from "@/actions/match-sessions.actions";
import { arenaThemeMode } from "@/lib/arena-theme";
import { getCachedSession } from "@/lib/get-session";
import { listMyTeamSummaries } from "@/lib/team-summaries";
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

    const [myStatus, teams] = await Promise.all([
      userId ? getUserEventAttendanceStatus(event.id, userId) : null,
      userId && arenaThemeMode(process.env.ARENA_THEME_MODE) === "pilot"
        ? listMyTeamSummaries(userId)
        : [],
    ]);

    return (
      <AthleteEventDetail
        event={event}
        teamName={teams.find(team => team.id === event.teamId)?.name}
        userId={userId}
        userName={userName}
        initialMyStatus={myStatus}
      />
    );
  } catch (error) {
    unstable_rethrow(error);
    notFound();
  }
}
