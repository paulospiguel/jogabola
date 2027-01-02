"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, CalendarPlus, Shield, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useState } from "react";
import { getEvents } from "@/actions/match-sessions.actions";
import { AddPlayerSheet } from "@/components/arena/add-player-sheet";
import { CreateEventSheet } from "@/components/arena/create-event-sheet";
import { CreateTeamSheet } from "@/components/arena/create-team-sheet";
import { PendingTransferCards } from "@/components/arena/pending-transfer-card";
import { ArenaQueryError } from "@/components/arena/query-state";
import { useTeamGate } from "@/components/arena/team-gate-context";
import { useArenaTask } from "@/hooks/use-arena-task";
import { useDashboardData } from "@/hooks/use-dashboard";
import { useEventAttendance } from "@/hooks/use-event-attendance";
import { useHasEventDraft } from "@/hooks/use-event-draft";
import { usePayments } from "@/hooks/use-payments";
import { FEATURES } from "@/lib/features";
import { buildDashboardViewModel } from "../_utils/dashboard-cockpit";
import { matchReplies } from "../_utils/home-view";
import { DashboardMatchdayHero } from "./dashboard-matchday-hero";
import {
  DashboardActivity,
  DashboardNotice,
  DashboardPanoramaBento,
} from "./dashboard-panorama-bento";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { EmptyCalendar, FirstVisit } from "./dashboard-welcome";
import "./arena-home.css";

type SheetType = "create-event" | "add-player" | "create-team" | null;

function useHomeFeed(userId: string, eventId?: number) {
  const notice = useQuery({
    queryKey: ["dashboard", "event-notices", eventId],
    enabled: !!eventId,
    queryFn: async () => {
      if (!eventId) return null;
      const { getEventNotices } = await import("@/actions/notices.actions");
      const result = await getEventNotices(eventId);
      if (!result.success) throw new Error("Cannot load event notices");
      return result.data[0]?.message ?? null;
    },
    staleTime: 30000,
    retry: 1,
  });
  const feed = useQuery({
    queryKey: ["dashboard", "recent-notifications", userId],
    enabled: !!eventId,
    queryFn: async () => {
      const { getNotifications } = await import(
        "@/actions/notifications.actions"
      );
      const result = await getNotifications();
      return result.success ? result.data.slice(0, 2) : [];
    },
    staleTime: 60000,
  });
  return { notice, notifications: feed.data ?? [] };
}

export function ArenaDashboard({
  userId,
  personal,
}: {
  userId: string;
  personal?: ReactNode;
}) {
  const dash = useTranslations("arenaDashboard");
  const t = useTranslations("arenaHome");
  const nav = useTranslations("arenaNav");
  const { role } = useTeamGate();
  const [sheet, setSheet] = useState<SheetType>(null);
  const {
    activeTeam: team,
    activeTeamId,
    myTeams,
    events,
    teamsError,
    retryTeams,
    teamsLoading,
    eventsState,
    squadState,
    activeTeamCan,
  } = useDashboardData();
  const c = useTranslations("callups");
  const resume = useHasEventDraft(userId, activeTeamId ?? 0);
  const queryClient = useQueryClient();
  const [now, setNow] = useState(() => new Date());
  const {
    activeEvent: event,
    secondaryEvents,
    showDiscover,
  } = buildDashboardViewModel({
    hasTeam: !!team,
    access: team,
    events,
    squadCount: squadState.data.length,
    now,
    isDiscoverFeatureActive: FEATURES.rankings || FEATURES.seasonHistory,
    hasDiscoverContent: true,
  });
  const attendance = useEventAttendance(event?.id ?? 0, userId);
  const replies = matchReplies(attendance, userId);
  const payments = usePayments();
  const { notice, notifications } = useHomeFeed(userId, event?.id);
  const create = activeTeamCan("events.manage");
  const track = useArenaTask(
    "dashboard",
    activeTeamId ?? undefined,
    !!team &&
      create &&
      !teamsLoading &&
      !teamsError &&
      !eventsState.isInitialLoading,
    true,
  );
  const roster = activeTeamCan("roster.manage");
  const manage =
    activeTeamCan("attendance.manage") || activeTeamCan("communication.manage");
  const finance = activeTeamCan("payments.manage");
  const history = useQuery({
    networkMode: "always",
    retry: false,
    queryKey: ["dashboard", "has-history", activeTeamId],
    enabled:
      !!team &&
      create &&
      !eventsState.error &&
      !eventsState.isInitialLoading &&
      events.length === 0,
    queryFn: async () => {
      if (!activeTeamId) return null;
      const result = await getEvents({
        teamId: activeTeamId,
        upcomingOnly: false,
        limit: 1,
      });
      return result.success ? result.data.length > 0 : null;
    },
  });
  const hasTools = create || roster || manage || finance;
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  function open(next: SheetType) {
    if (next === "create-event") track("first_action");
    setSheet(next);
  }
  const eventNotice = event ? (
    <DashboardNotice
      event={event}
      text={notice.data ?? undefined}
      error={notice.isError}
      retry={() => void notice.refetch()}
    />
  ) : null;
  const createTeamSheet =
    sheet === "create-team" ? (
      <CreateTeamSheet
        expectedAccountId={userId}
        onClose={() => setSheet(null)}
      />
    ) : null;

  if (
    teamsError ||
    teamsLoading ||
    (!team && myTeams.length > 0) ||
    (team && eventsState.isInitialLoading)
  )
    return (
      <>
        {createTeamSheet}
        {teamsError ? (
          <ArenaQueryError
            title={t("teamsError")}
            onRetry={() => void retryTeams()}
            retryLabel={dash("cockpit.retry")}
          />
        ) : (
          <DashboardSkeleton />
        )}
      </>
    );
  if (!team)
    return (
      <>
        {createTeamSheet}
        <FirstVisit
          athlete={role === "athlete"}
          personal={personal}
          create={() => open("create-team")}
        />
      </>
    );

  return (
    <>
      {createTeamSheet}
      {sheet === "create-event" && create && (
        <CreateEventSheet
          key={`${userId}-event-${team.id}`}
          teamName={team.name}
          userId={userId}
          teamId={team.id}
          onClose={() => setSheet(null)}
          onCreateError={() => track("error")}
          onCreated={() => {
            track("completed");
            queryClient.setQueryData(
              ["dashboard", "has-history", team.id],
              true,
            );
            void queryClient.invalidateQueries({
              queryKey: ["events", team.id],
            });
            void queryClient.invalidateQueries({
              queryKey: ["dashboard", "events", team.id],
            });
          }}
        />
      )}
      {sheet === "add-player" && roster && (
        <AddPlayerSheet
          key={`athlete-${team.id}`}
          teamId={team.id}
          onClose={() => setSheet(null)}
        />
      )}
      <div
        className="pitch-home"
        key={team.id}
        data-empty={!event}
        data-manager={hasTools}
      >
        {eventsState.error ? (
          <ArenaQueryError
            title={dash("cockpit.eventsErrorTitle")}
            description={dash("cockpit.eventsErrorDescription")}
            onRetry={eventsState.refetch}
            isRetrying={eventsState.isFetching}
            retryLabel={dash("cockpit.retry")}
          />
        ) : event ? (
          <DashboardMatchdayHero
            key={event.id}
            event={event}
            replies={replies}
            canManage={manage}
            loading={attendance.isLoading}
          />
        ) : (
          <EmptyCalendar
            canCreate={create}
            resume={resume}
            name={team.name}
            first={
              !events.length &&
              !history.isFetching &&
              !history.isError &&
              history.data === false
            }
            create={() => open("create-event")}
          />
        )}
        <div className="pitch-info">
          {personal}
          <PendingTransferCards className="pitch-transfer" />
          {(event || !!eventsState.error) && hasTools && (
            <section
              aria-label={dash("quickActions.label")}
              className="pitch-actions"
            >
              {create ? (
                <button
                  type="button"
                  className="press pitch-new"
                  aria-label={
                    resume ? c("resume") : dash("cockpit.createEvent")
                  }
                  onClick={() => open("create-event")}
                >
                  <CalendarPlus size={19} aria-hidden />
                  {resume ? c("resumeShort") : dash("cockpit.createEvent")}
                </button>
              ) : (
                <Link href="/arena/events" className="press">
                  <Calendar size={19} aria-hidden />
                  {nav("events")}
                </Link>
              )}
              {roster ? (
                <button
                  type="button"
                  className="press"
                  aria-label={dash("cockpit.addPlayer")}
                  onClick={() => open("add-player")}
                >
                  <UserPlus size={19} aria-hidden />
                  {dash("actions.athlete")}
                </button>
              ) : (
                <Link href="/arena/squads" className="press">
                  <Users size={19} aria-hidden />
                  {nav("squads")}
                </Link>
              )}
              <Link href="/arena/team" className="press">
                <Shield size={19} aria-hidden />
                {t("team")}
              </Link>
            </section>
          )}
          {!hasTools && eventNotice}
          {event && !hasTools && <h2>{t("yourTeam")}</h2>}
          <DashboardPanoramaBento
            team={team}
            finance={finance}
            payments={payments}
            squad={squadState}
            roster={roster}
            next={secondaryEvents[0]}
            empty={!event}
            add={() => open("add-player")}
          />
          {hasTools && eventNotice}
        </div>
        {event && (
          <DashboardActivity
            eventId={event.id}
            pending={manage ? (replies?.pending ?? 0) : 0}
            finance={finance}
            payments={payments}
            notices={notifications}
          />
        )}
        {showDiscover && (
          <nav className="pitch-actions" aria-label={dash("sections.discover")}>
            {FEATURES.rankings && (
              <Link href="/arena/rankings" className="press">
                {dash("sections.rankings")}
              </Link>
            )}
            {FEATURES.seasonHistory && (
              <Link href="/arena/historical" className="press">
                {dash("sections.historical")}
              </Link>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
