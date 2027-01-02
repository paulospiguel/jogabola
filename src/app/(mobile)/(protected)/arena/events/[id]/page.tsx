import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  getEventRoster,
  getUserEventAttendanceStatus,
} from "@/actions/attendance.actions";
import { getEvent } from "@/actions/match-sessions.actions";
import { LockedTeamProvider } from "@/components/arena/locked-team-context";
import { isChatRealtimeConfigured } from "@/lib/ably";
import { getCachedSession } from "@/lib/get-session";
import { accessCan, accessCanView, getTeamAccess } from "@/lib/team-authz";
import { EventDetail } from "./_components/event-detail";

interface Params {
  params: Promise<{ id: string }>;
}

export default async function ArenaEventDetailPage({ params }: Params) {
  const { id } = await params;
  // id can be slug or numeric id
  const eventIdOrSlug = id;
  const t = await getTranslations("arenaEvents");

  const session = await getCachedSession();
  const user = session?.user;

  // Fetch event first so we have the slug and id
  const result = await getEvent(eventIdOrSlug);
  const event = result.success ? result.data : null;

  if (!event) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-arena-text-muted">
        {t("eventNotFound")}
      </div>
    );
  }

  const eventId = event.id;

  if (!user) {
    redirect(`/event/${event.slug || event.id}`);
  }

  const access = await getTeamAccess(user.id, event.teamId);
  const canAccessTeam = accessCanView(access);
  if (!canAccessTeam) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-arena-text-muted">
        {t("eventNotFound")}
      </div>
    );
  }

  const [rosterResult, initialMyStatus] = await Promise.all([
    getEventRoster(eventId),
    getUserEventAttendanceStatus(eventId, user.id),
  ]);
  return (
    <LockedTeamProvider teamId={event.teamId}>
      <EventDetail
        key={event.id}
        event={event}
        userId={user.id}
        canEdit={accessCan(access, "events.manage")}
        canManageAttendance={accessCan(access, "attendance.manage")}
        canCloseMatch={accessCan(access, "match.manage")}
        isAthlete={access.isAthlete}
        canManageNotices={accessCan(access, "communication.manage")}
        mainRoster={rosterResult.success ? rosterResult.data.main : []}
        realtimeEnabled={isChatRealtimeConfigured()}
        initialMyStatus={initialMyStatus}
      />
    </LockedTeamProvider>
  );
}
