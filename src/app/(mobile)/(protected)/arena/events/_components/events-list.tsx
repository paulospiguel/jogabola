"use client";

import { useQueryClient } from "@tanstack/react-query";
import { startOfWeek } from "date-fns";
import { motion } from "framer-motion";
import { Calendar, ChevronDown, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { CalendarEvents } from "@/app/(mobile)/(protected)/arena/calendar/_components/calendar-events";
import type { SessionRow } from "@/app/(mobile)/(protected)/arena/calendar/_types/calendar-events";
import { CreateEventSheet } from "@/components/arena/create-event-sheet";
import { Cta } from "@/components/arena/cta";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import {
  ArenaQueryError,
  deriveQueryViewState,
} from "@/components/arena/query-state";
import { LoadingStatus } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { useEvents } from "@/hooks/use-events";
import { useTeams } from "@/hooks/use-teams";
import { cn } from "@/lib/utils";
import type { EventView } from "@/types/events";
import {
  buildWeekStripDays,
  partitionEventsByDate,
  toLocalDateKey,
} from "../_utils/events-view";
import {
  CompactEventTimelineItem,
  FeaturedEventTimelineItem,
} from "./events-timeline";
import { EventsWeekStrip } from "./events-week-strip";

interface EventsListProps {
  upcoming: EventView[];
  past: EventView[];
  initialView?: "list" | "calendar";
  initialCalendarEvents?: SessionRow[];
  initialWeekStart?: string;
}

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
              className="h-[68px] rounded-xl"
            />
          ))}
        </div>
        <div className="space-y-4 pl-6">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
      </div>
    </>
  );
}

export function EventsList({
  upcoming,
  past,
  initialView = "list",
  initialCalendarEvents = [],
  initialWeekStart,
}: EventsListProps) {
  const t = useTranslations("arenaEvents");
  const tCommon = useTranslations("common");
  const tSquad = useTranslations("arenaSquad");
  const router = useRouter();
  const queryClient = useQueryClient();

  const [sheet, setSheet] = useState(false);
  const [view, setView] = useState<EventsViewMode>(initialView);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [showPast, setShowPast] = useState(false);
  const [fallbackWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 }).toISOString(),
  );
  const resolvedWeekStart = initialWeekStart ?? fallbackWeekStart;

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  const switchView = (nextView: EventsViewMode) => {
    setView(nextView);
    const nextUrl =
      nextView === "calendar" ? "/arena/events?view=calendar" : "/arena/events";
    window.history.replaceState(null, "", nextUrl);
  };

  const { activeTeamId, activeTeamCan } = useTeams();
  const canCreateEvent = activeTeamCan("events.manage");
  const {
    events,
    isLoading: eventsLoading,
    isRefetching: eventsRefetching,
    error: eventsError,
    refetch: refetchEvents,
  } = useEvents({
    upcomingOnly: false,
    limit: 50,
    enabled: Boolean(activeTeamId),
  });

  const fallbackEvents = useMemo(
    () => [...upcoming, ...past],
    [upcoming, past],
  );
  const hasSettledQueryData = Boolean(activeTeamId) && !eventsLoading;
  const sourceEvents = hasSettledQueryData ? events : fallbackEvents;

  const eventsViewState = deriveQueryViewState({
    hasData: sourceEvents.length > 0,
    isInitialLoading:
      Boolean(activeTeamId) && eventsLoading && fallbackEvents.length === 0,
    isFetching: Boolean(activeTeamId) && (eventsLoading || eventsRefetching),
    error: activeTeamId ? eventsError : null,
  });

  const now = useMemo(() => new Date(), []);
  const { upcoming: visibleUpcoming, past: visiblePast } = useMemo(
    () => partitionEventsByDate(sourceEvents, now),
    [sourceEvents, now],
  );

  const weekDays = useMemo(
    () => buildWeekStripDays(now, sourceEvents),
    [now, sourceEvents],
  );

  const filteredUpcoming = useMemo(() => {
    if (!selectedDateKey) return visibleUpcoming;
    return visibleUpcoming.filter(
      event => toLocalDateKey(new Date(event.startDate)) === selectedDateKey,
    );
  }, [visibleUpcoming, selectedDateKey]);

  const [featured, ...restUpcoming] = filteredUpcoming;
  const hasAnyEvents = visibleUpcoming.length > 0 || visiblePast.length > 0;
  const showHeaderCreate =
    canCreateEvent && (view === "calendar" || hasAnyEvents);

  return (
    <>
      {sheet ? (
        <CreateEventSheet
          onClose={() => setSheet(false)}
          onCreated={() => {
            void queryClient.invalidateQueries({ queryKey: ["events"] });
            router.refresh();
          }}
          teamId={activeTeamId ?? undefined}
        />
      ) : null}

      <motion.div
        className="jb-page"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
      >
        <div
          className={cn(
            "jb-page-inner mx-auto max-w-2xl space-y-5 pb-20 lg:max-w-6xl",
          )}
        >
          <header className="space-y-3">
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <h1 className="jb-title uppercase tracking-tight">
                {t("title")}
              </h1>
              {eventsViewState.status === "success" &&
                eventsViewState.isRefreshing && (
                  <LoadingStatus label={tCommon("updating")} />
                )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <fieldset
                aria-label={tSquad("view.label")}
                className="inline-flex min-h-11 items-center gap-1 rounded-full bg-arena-surface-el p-1"
              >
                <button
                  type="button"
                  aria-pressed={view === "list"}
                  onClick={() => switchView("list")}
                  className={cn(
                    "press inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors",
                    view === "list"
                      ? "bg-arena-text text-arena-bg dark:bg-arena-primary dark:text-arena-on-primary"
                      : "text-arena-text-sec hover:text-arena-text",
                  )}
                >
                  {tSquad("view.list")}
                </button>
                <button
                  type="button"
                  aria-pressed={view === "calendar"}
                  onClick={() => switchView("calendar")}
                  className={cn(
                    "press inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors",
                    view === "calendar"
                      ? "bg-arena-text text-arena-bg dark:bg-arena-primary dark:text-arena-on-primary"
                      : "text-arena-text-sec hover:text-arena-text",
                  )}
                >
                  {t("actions.viewCalendar")}
                </button>
              </fieldset>

              {showHeaderCreate && (
                <button
                  type="button"
                  onClick={() => setSheet(true)}
                  className="press inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-arena-primary bg-arena-surface px-4 text-sm font-bold text-arena-primary transition-colors hover:bg-arena-primary/10"
                >
                  <Plus size={15} strokeWidth={2.6} aria-hidden="true" />
                  <span>{t("actions.create")}</span>
                </button>
              )}
            </div>
          </header>

          {view === "calendar" ? (
            <CalendarEvents
              hideHeader
              initialEvents={initialCalendarEvents}
              initialWeekStart={resolvedWeekStart}
            />
          ) : eventsViewState.status === "loading" ? (
            <EventsListSkeleton />
          ) : eventsViewState.status === "error" ? (
            <ArenaQueryError
              title={t("empty.errorTitle")}
              description={t("empty.errorDescription")}
              retryLabel={t("actions.retry")}
              onRetry={() => void refetchEvents()}
              isRetrying={eventsRefetching}
            />
          ) : !hasAnyEvents ? (
            <ArenaEmptyState
              icon={Calendar}
              title={t("empty.title")}
              description={
                canCreateEvent
                  ? t("empty.subtitle")
                  : t("hero.noEventsMemberDescription")
              }
              action={
                canCreateEvent ? (
                  <Cta
                    variant="primary"
                    size="sm"
                    onClick={() => setSheet(true)}
                  >
                    <Plus size={14} />
                    {t("actions.createEvent")}
                  </Cta>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchView("calendar")}
                    className="jb-action press"
                  >
                    <Calendar size={14} />
                    {t("actions.viewCalendar")}
                  </button>
                )
              }
            />
          ) : (
            <div className="space-y-5">
              <EventsWeekStrip
                days={weekDays}
                selectedDateKey={selectedDateKey}
                onSelectDay={setSelectedDateKey}
              />

              {featured ? (
                <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-8 lg:space-y-0">
                  <ol className="relative lg:sticky lg:top-6">
                    <FeaturedEventTimelineItem
                      event={featured}
                      canManage={canCreateEvent}
                    />
                  </ol>
                  {restUpcoming.length > 0 && (
                    <ol className="relative space-y-4 before:absolute before:bottom-4 before:left-[5px] before:top-3 before:w-[2px] before:bg-arena-border/60">
                      {restUpcoming.map(event => (
                        <CompactEventTimelineItem
                          key={event.id}
                          event={event}
                        />
                      ))}
                    </ol>
                  )}
                </div>
              ) : selectedDateKey ? (
                <div className="rounded-2xl border border-arena-border bg-arena-surface px-4 py-8 text-center space-y-3">
                  <p className="text-sm font-medium text-arena-text-sec">
                    {t("weekStrip.noEventsForDay")}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedDateKey(null)}
                    className="press inline-flex min-h-11 items-center rounded-full border border-arena-border bg-arena-surface-el px-4 text-sm font-semibold text-arena-text hover:border-arena-primary"
                  >
                    {t("weekStrip.showAll")}
                  </button>
                </div>
              ) : (
                <ArenaEmptyState
                  icon={Calendar}
                  title={t("sections.noWeekEvents")}
                  description={canCreateEvent ? t("empty.subtitle") : undefined}
                  action={
                    canCreateEvent ? (
                      <Cta
                        variant="primary"
                        size="sm"
                        onClick={() => setSheet(true)}
                      >
                        <Plus size={14} />
                        {t("actions.createEvent")}
                      </Cta>
                    ) : undefined
                  }
                />
              )}

              {visiblePast.length > 0 && (
                <section className="space-y-4 pt-1">
                  <div className="flex justify-center">
                    <button
                      type="button"
                      aria-expanded={showPast}
                      onClick={() => setShowPast(prev => !prev)}
                      className="press inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-arena-text transition-colors hover:text-arena-primary"
                    >
                      <span>
                        {t("timeline.viewPast", { count: visiblePast.length })}
                      </span>
                      <ChevronDown
                        size={16}
                        strokeWidth={2.4}
                        aria-hidden="true"
                        className={cn(
                          "transition-transform",
                          showPast && "rotate-180",
                        )}
                      />
                    </button>
                  </div>

                  {showPast && (
                    <ol className="relative space-y-4 before:absolute before:bottom-4 before:left-[5px] before:top-3 before:w-[2px] before:bg-arena-border/50">
                      {visiblePast.slice(0, 12).map(event => (
                        <CompactEventTimelineItem
                          key={event.id}
                          event={event}
                          showStatus
                        />
                      ))}
                    </ol>
                  )}
                </section>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}
