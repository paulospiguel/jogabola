import { CalendarX } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  getEventRoster,
  getUserEventAttendanceStatus,
} from "@/actions/attendance.actions";
import { getEvent } from "@/actions/match-sessions.actions";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { LockedTeamProvider } from "@/components/arena/locked-team-context";
import { isChatRealtimeConfigured } from "@/lib/ably";
import { getCachedSession } from "@/lib/get-session";
import { accessCan, accessCanView, getTeamAccess } from "@/lib/team-authz";
import { EventDetail } from "./_components/event-detail";

interface Params {
  params: Promise<{ id: string }>;
}

async function EventNotFound() {
  const t = await getTranslations("arenaEvents");
  return (
    <div className="jb-page flex items-center justify-center">
      <ArenaEmptyState
        icon={CalendarX}
        title={t("eventNotFound")}
        description={t("eventNotFoundDescription")}
        className="max-w-md"
        action={
          <Link
            href="/arena/events"
            className="press inline-flex min-h-11 items-center rounded-arena-control border border-arena-border bg-arena-surface px-4 text-arena-body font-bold text-arena-text transition-colors hover:border-arena-primary/50"
          >
            {t("backToEvents")}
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

  const session = await getCachedSession();
  const user = session?.user;

  // Fetch event first so we have the slug and id
  const result = await getEvent(eventIdOrSlug);
  const event = result.success ? result.data : null;

  if (!event) {
    return <EventNotFound />;
  }

  const eventId = event.id;

  if (!user) {
    redirect(`/event/${event.slug || event.id}`);
  }

  const access = await getTeamAccess(user.id, event.teamId);
  const canAccessTeam = accessCanView(access);
  if (!canAccessTeam) {
    return <EventNotFound />;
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
