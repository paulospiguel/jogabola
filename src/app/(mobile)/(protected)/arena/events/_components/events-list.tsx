"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { startOfWeek } from "date-fns";
import {
  Calendar,
  CalendarPlus,
  ChevronDown,
  History,
  List,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { getEvents } from "@/actions/match-sessions.actions";
import { CalendarEvents } from "@/app/(mobile)/(protected)/arena/calendar/_components/calendar-events";
import { CreateEventSheet } from "@/components/arena/create-event-sheet";
import { FixturePhoto } from "@/components/arena/fixture-photo";
import { ArenaQueryError } from "@/components/arena/query-state";
import {
  SCREEN_HEADER_PRIMARY_ACTION,
  ScreenHeader,
} from "@/components/arena/screen-header";
import { useTeamGate } from "@/components/arena/team-gate-context";
import { LoadingStatus } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { useHasEventDraft } from "@/hooks/use-event-draft";
import { useTeams } from "@/hooks/use-teams";
import type { EventView } from "@/types/events";
import {
  buildWeekStripDays,
  partitionEventsByDate,
} from "../_utils/events-view";
import {
  CompactEventTimelineItem,
  FeaturedEventTimelineItem,
} from "./events-timeline";
import { EventsWeekStrip } from "./events-week-strip";

type EventsViewMode = "list" | "calendar";

function EventsListSkeleton() {
  return (
    <>
      <LoadingStatus className="flex justify-center" />
      <div className="space-y-5" aria-hidden="true">
        <div className="grid grid-cols-7 gap-1.5">
          {[0, 1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton
              key={`day-skeleton-${i}`}
              className="h-[68px] rounded-arena-control"
            />
          ))}
        </div>
        <div className="space-y-4 pl-6">
          <Skeleton className="h-52 rounded-arena-card" />
          <Skeleton className="h-20 rounded-arena-card" />
          <Skeleton className="h-20 rounded-arena-card" />
        </div>
      </div>
    </>
  );
}

interface Props {
  userId: string;
  initialView: EventsViewMode;
}
export function EventsList(props: Props) {
  const { activeTeam, activeTeamCan, myTeams, isLoading, teamsError, refetch } =
    useTeams();
  const athlete = useTeamGate().role === "athlete";
  const t = useTranslations("arenaHome"),
    e = useTranslations("arenaEvents"),
    personal = useTranslations("personalCallups");
  return (
    <div className="callups">
      {teamsError ? (
        <ArenaQueryError
          title={t("teamsError")}
          description={e("empty.errorDescription")}
          retryLabel={e("actions.retry")}
          onRetry={() => void refetch()}
        />
      ) : activeTeam ? (
        <TeamAgenda
          key={activeTeam.id}
          {...props}
          teamId={activeTeam.id}
          name={activeTeam.name}
          create={activeTeamCan("events.manage")}
          manage={
            activeTeamCan("attendance.manage") ||
            activeTeamCan("communication.manage")
          }
        />
      ) : isLoading || myTeams.length ? (
        <EventsListSkeleton />
      ) : (
        <div className="fixture-empty">
          <CalendarPlus />
          <h1>{athlete ? personal("games") : t("noTeam")}</h1>
          <p>{t(athlete ? "invitation" : "teamIntro")}</p>
          <Link
            className="press fixture-primary"
            href={athlete ? "/arena/my-games" : "/arena"}
          >
            {athlete ? personal("games") : t("nameTeam")}
          </Link>
        </div>
      )}
    </div>
  );
}
function TeamAgenda({
  teamId,
  userId,
  name,
  create,
  manage,
  initialView,
}: Props & { teamId: number; name: string; create: boolean; manage: boolean }) {
  const resume = useHasEventDraft(userId, teamId);
  const scope = useTranslations("clubWorkspace");
  const dash = useTranslations("arenaDashboard.cockpit");
  const t = useTranslations("arenaEvents"),
    c = useTranslations("callups"),
    home = useTranslations("arenaHome"),
    squad = useTranslations("arenaSquad");
  const locale = useLocale(),
    router = useRouter(),
    client = useQueryClient();
  const [sheet, setSheet] = useState(false),
    [view, setView] = useState(initialView),
    [day, setDay] = useState<string | null>(null),
    [history, setHistory] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => setView(initialView), [initialView]);
  function switchView(mode: EventsViewMode) {
    setView(mode);
    window.history.replaceState(
      null,
      "",
      mode === "calendar" ? "/arena/events?view=calendar" : "/arena/events",
    );
  }
  const query = useQuery({
    networkMode: "always",
    retry: false,
    queryKey: ["events", teamId, "agenda"],
    staleTime: 0,
    enabled: view === "list",
    queryFn: async () => {
      const result = await getEvents({ teamId, limit: 50, agenda: true });
      if (!result.success) throw Error(result.error.code);
      return result.data;
    },
  });
  const events = query.data ?? [];
  const {
    upcoming: [next, ...rest],
    past,
  } = partitionEventsByDate(events, now, day);
  function rows(items: EventView[], past = false) {
    const month = (e: EventView) =>
      e.startDate.toLocaleDateString(locale, {
        month: "long",
        year: "numeric",
      });
    return items.map((event, i) => (
      <div key={event.id}>
        {((i === 0 && past) ||
          month(event) !==
            (i === 0 ? next && month(next) : month(items[i - 1]))) && (
          <h3 className="fixture-month">{month(event)}</h3>
        )}
        <CompactEventTimelineItem event={event} index={i} />
      </div>
    ));
  }
  return (
    <>
      {sheet && create && (
        <CreateEventSheet
          teamName={name}
          userId={userId}
          teamId={teamId}
          onClose={() => setSheet(false)}
          onCreated={() => {
            client.setQueryData(["dashboard", "has-history", teamId], true);
            void client.invalidateQueries({ queryKey: ["events", teamId] });
            void client.invalidateQueries({
              queryKey: ["dashboard", "events", teamId],
            });
            setDay(null);
            switchView("list");
            router.refresh();
          }}
        />
      )}
      <div className="fixture-head">
        <ScreenHeader
          title={c("title")}
          className="w-full min-[1050px]:flex-1"
          actions={
            create &&
            (view === "calendar" || events.length > 0 || query.isError) && (
              <button
                type="button"
                className={SCREEN_HEADER_PRIMARY_ACTION}
                onClick={() => setSheet(true)}
              >
                <Plus size={18} aria-hidden />
                {resume ? c("resumeShort") : t("actions.create")}
              </button>
            )
          }
        />
        <fieldset aria-label={squad("view.label")} className="fixture-switch">
          <button
            type="button"
            className="press"
            aria-pressed={view === "list"}
            onClick={() => switchView("list")}
          >
            <List />
            {squad("view.list")}
          </button>
          <button
            type="button"
            className="press"
            aria-pressed={view === "calendar"}
            onClick={() => switchView("calendar")}
          >
            <Calendar />
            {t("actions.viewCalendar")}
          </button>
        </fieldset>
      </div>
      <p className="mb-3 text-arena-meta leading-relaxed text-arena-text-sec wrap-anywhere">
        <strong className="text-arena-text">{name}</strong> · {scope("callups")}
      </p>
      {view === "calendar" ? (
        <CalendarEvents
          hideHeader
          initialEvents={[]}
          initialWeekStart={startOfWeek(now, { weekStartsOn: 1 }).toISOString()}
        />
      ) : query.isPending ? (
        <EventsListSkeleton />
      ) : query.isError ? (
        <ArenaQueryError
          title={t("empty.errorTitle")}
          description={t("empty.errorDescription")}
          retryLabel={t("actions.retry")}
          onRetry={() => void query.refetch()}
          isRetrying={query.isRefetching}
        />
      ) : !events.length ? (
        <div className="fixture-empty">
          <div className="fixture-face">
            <FixturePhoto scene={create ? "tunel" : "bola"} />
            <span className="fixture-label">{name}</span>
          </div>
          <div>
            {create ? <CalendarPlus /> : <Calendar />}
            <h2>{home(create ? "schedule" : "noEvents")}</h2>
            <p>{create ? c("first") : c("empty", { name })}</p>
            {create ? (
              <button
                type="button"
                className="press fixture-primary"
                onClick={() => setSheet(true)}
              >
                {resume ? c("resume") : c("create")} <Plus />
              </button>
            ) : (
              <Link href="/arena/squads" className="press fixture-primary">
                {dash("viewSquad")}
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          <EventsWeekStrip
            days={buildWeekStripDays(now, events)}
            selectedDateKey={day}
            onSelectDay={key => {
              setDay(key);
              setHistory(!!key);
            }}
          />
          <div className="fixture-agenda">
            {next ? (
              <FeaturedEventTimelineItem
                key={next.id}
                event={next}
                canManage={manage || create}
                canSeePending={manage}
                userId={userId}
              />
            ) : day && past.length ? null : (
              <div className="fixture-gap">
                <Calendar />
                {day ? t("weekStrip.noEventsForDay") : c("noUpcoming")}
                {day ? (
                  <button
                    type="button"
                    className="press"
                    onClick={() => setDay(null)}
                  >
                    {t("weekStrip.showAll")}
                  </button>
                ) : create ? (
                  <button
                    type="button"
                    className="press"
                    onClick={() => setSheet(true)}
                  >
                    {resume ? c("resume") : c("create")}
                  </button>
                ) : (
                  <Link href="/arena/squads" className="press">
                    {dash("viewSquad")}
                  </Link>
                )}
              </div>
            )}
            <section className="fixture-upcoming">
              {rest.length > 0 && (
                <>
                  <h2 className="fixture-label">{home("next")}</h2>
                  {rows(rest)}
                </>
              )}
              {past.length > 0 && (
                <>
                  <button
                    type="button"
                    aria-expanded={history}
                    className="press fixture-history"
                    onClick={() => setHistory(!history)}
                  >
                    <History size={18} />
                    {c(past.length >= 50 ? "recent" : "past", {
                      count: past.length,
                    })}
                    <ChevronDown size={18} />
                  </button>
                  {history && rows(past, true)}
                </>
              )}
              {((history && past.length >= 50) ||
                events.length - past.length >= 50) &&
                !day && (
                  <button
                    type="button"
                    className="press fixture-history"
                    onClick={() => switchView("calendar")}
                  >
                    <Calendar size={17} />
                    {c("more")}
                  </button>
                )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
