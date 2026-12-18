import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  getEventRoster,
  getUserEventAttendanceStatus,
} from "@/actions/attendance.actions";
import { getEventMessages } from "@/actions/event-chat.actions";
import { getEvent } from "@/actions/match-sessions.actions";
import { LockedTeamProvider } from "@/components/arena/locked-team-context";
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

  const [rosterResult, chatResult, initialMyStatus] = await Promise.all([
    getEventRoster(eventId),
    getEventMessages(eventId),
    getUserEventAttendanceStatus(eventId, user.id),
  ]);
  return (
    <div className="jb-page" style={{ paddingLeft: 0, paddingRight: 0 }}>
      <div className="jb-page-inner max-w-5xl">
        <LockedTeamProvider teamId={event.teamId}>
          <EventDetail
            event={event}
            userId={user.id}
            canEdit={accessCan(access, "events.manage")}
            canManageAttendance={accessCan(access, "attendance.manage")}
            isAthlete={access.isAthlete}
            canManageNotices={accessCan(access, "communication.manage")}
            mainRoster={rosterResult.success ? rosterResult.data.main : []}
            canChat={chatResult.success}
            initialChatMessages={chatResult.success ? chatResult.data : []}
            initialMyStatus={initialMyStatus}
          />
        </LockedTeamProvider>
      </div>
    </div>
  );
}
