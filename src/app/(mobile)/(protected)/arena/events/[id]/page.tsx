import { CalendarX } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  getEventRoster,
  getUserEventAttendanceStatus,
} from "@/actions/attendance.actions";
import { getEventMessages } from "@/actions/event-chat.actions";
import { getEvent } from "@/actions/match-sessions.actions";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { LockedTeamProvider } from "@/components/arena/locked-team-context";
import { queryEventOrganizerByTeamId } from "@/db/queries/events";
import { getCachedSession } from "@/lib/get-session";
import { accessCan, accessCanView, getTeamAccess } from "@/lib/team-authz";
import { EventDetail } from "./_components/event-detail";

interface Params {
  params: Promise<{ id: string }>;
}

function EventNotFound({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: string;
}) {
  return (
    <div className="jb-page flex items-center justify-center">
      <ArenaEmptyState
        icon={CalendarX}
        title={title}
        description={description}
        className="max-w-md"
        action={
          <Link
            href="/arena/events"
            className="press inline-flex min-h-11 items-center rounded-xl border border-arena-border bg-arena-surface px-4 text-sm font-bold text-arena-text transition-colors hover:border-arena-primary/50"
          >
            {action}
          </Link>
        }
      />
    </div>
  );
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
      <EventNotFound
        title={t("eventNotFound")}
        description={t("eventNotFoundDescription")}
        action={t("backToEvents")}
      />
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
      <EventNotFound
        title={t("eventNotFound")}
        description={t("eventNotFoundDescription")}
        action={t("backToEvents")}
      />
    );
  }

  const [rosterResult, chatResult, initialMyStatus, organizer] =
    await Promise.all([
      getEventRoster(eventId),
      getEventMessages(eventId),
      getUserEventAttendanceStatus(eventId, user.id),
      queryEventOrganizerByTeamId(event.teamId),
    ]);
  return (
    <div className="jb-page" style={{ paddingLeft: 0, paddingRight: 0 }}>
      <div className="jb-page-inner max-w-5xl">
        <LockedTeamProvider teamId={event.teamId}>
          <EventDetail
            event={event}
            teamName={organizer?.teamName}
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
