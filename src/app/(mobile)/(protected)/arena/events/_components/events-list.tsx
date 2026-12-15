"use client";

import { useQueryClient } from "@tanstack/react-query";
import { startOfWeek } from "date-fns";
import { motion } from "framer-motion";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  List,
  MapPin,
  Plus,
  Repeat,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { CalendarEvents } from "@/app/(mobile)/(protected)/arena/calendar/_components/calendar-events";
import type { SessionRow } from "@/app/(mobile)/(protected)/arena/calendar/_types/calendar-events";
import { JbAvatar } from "@/components/arena/avatar";
import { CreateEventSheet } from "@/components/arena/create-event-sheet";
import { Cta } from "@/components/arena/cta";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import {
  ArenaQueryError,
  deriveQueryViewState,
} from "@/components/arena/query-state";
import { ArenaStatTile } from "@/components/arena/stat-tile";
import { JbIcon } from "@/components/icons/jb/jb-icon";
import { useEventAttendance } from "@/hooks/use-event-attendance";
import { useEvents } from "@/hooks/use-events";
import { useTeams } from "@/hooks/use-teams";
import { cn } from "@/lib/utils";
import type { EventStatus, EventView } from "@/types/events";
import { partitionEventsByDate } from "../_utils/events-view";

interface EventsListProps {
  upcoming: EventView[];
  past: EventView[];
  initialView?: "list" | "calendar";
  initialCalendarEvents?: SessionRow[];
  initialWeekStart?: string;
}

type EventsDeckTab = "thisWeek" | "past";
type EventsViewMode = "list" | "calendar";

const STATUS_CONFIG: Record<EventStatus, { label: string; className: string }> =
  {
    scheduled: {
      label: "status.scheduled",
      className: "text-arena-info bg-arena-info/12 border-arena-info/30",
    },
    confirmed: {
      label: "status.confirmed",
      className:
        "text-arena-success bg-arena-success/12 border-arena-success/30",
    },
    cancelled: {
      label: "status.cancelled",
      className: "text-arena-danger bg-arena-danger/12 border-arena-danger/30",
    },
  };

function EventStatusBadge({ status }: { status: EventStatus }) {
  const t = useTranslations("arenaEvents");
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.scheduled;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-lg border px-2 py-[3px] text-[10px] font-bold uppercase leading-none tracking-wider",
        cfg.className,
      )}
    >
      {t(cfg.label)}
    </span>
  );
}

function RecurringBadge() {
  const t = useTranslations("arenaEvents");
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-arena-primary/30 bg-arena-primary/12 px-2 py-[3px] text-[10px] font-bold uppercase leading-none tracking-wider text-arena-primary">
      <Repeat size={10} strokeWidth={2.5} />
      {t("badges.recurring")}
    </span>
  );
}

function isGameEvent(event: EventView) {
  return (
    event.type === "match" ||
    event.type === "game" ||
    event.type === "partida" ||
    event.title.toLowerCase().includes("vs")
  );
}

function useEventDateParts(event: EventView | null) {
  const locale = useLocale();
  return useMemo(() => {
    if (!event) return { date: "", time: "" };
    const d = new Date(event.startDate);
    return {
      date: d.toLocaleDateString(locale, {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
      time: `${String(d.getHours()).padStart(2, "0")}h${String(
        d.getMinutes(),
      ).padStart(2, "0")}`,
    };
  }, [event, locale]);
}

function formatRowDateTime(event: EventView, locale: string) {
  const d = new Date(event.startDate);
  const date = d.toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const time = `${String(d.getHours()).padStart(2, "0")}h${String(
    d.getMinutes(),
  ).padStart(2, "0")}`;
  return `${date} · ${time}`;
}

function EventTierCard({ event }: { event: EventView }) {
  const locale = useLocale();
  const game = isGameEvent(event);
  return (
    <Link
      href={`/arena/events/${event.id}`}
      className={cn(
        "press jb-tier-card flex flex-col justify-between gap-4 p-4",
        game ? "jb-tier-primary" : "jb-tier-info",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "flex size-10 items-center justify-center rounded-xl border",
            game
              ? "border-arena-primary/35 bg-arena-primary/12 text-arena-primary"
              : "border-arena-info/35 bg-arena-info/12 text-arena-info",
          )}
        >
          <JbIcon name={game ? "ball" : "tactics"} size={20} />
        </span>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {event.recurrenceGroupId && <RecurringBadge />}
          <EventStatusBadge status={event.status} />
        </div>
      </div>

      <div className="min-w-0">
        <h3 className="jb-font-esports truncate text-[16px] font-extrabold italic text-arena-text">
          {event.title}
        </h3>
        <p className="mt-1 truncate text-xs font-medium text-arena-text-muted">
          {formatRowDateTime(event, locale)}
        </p>
        {event.location && (
          <p className="mt-1.5 flex items-center gap-1 truncate text-[11px] text-arena-text-sec">
            <MapPin size={11} className="shrink-0 text-arena-text-muted" />
            <span className="truncate">{event.location}</span>
          </p>
        )}
      </div>
    </Link>
  );
}

function HeroCard({
  event,
  position,
  total,
  onPrev,
  onNext,
}: {
  event: EventView;
  position: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  const t = useTranslations("arenaEvents");
  const { date, time } = useEventDateParts(event);
  const { confirmed } = useEventAttendance(event.id);
  const hasMultiple = total > 1;

  return (
    <div className="jb-hero-card jb-hero-card--live relative overflow-hidden p-5 sm:p-6">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-lg bg-arena-primary/15 text-arena-primary">
            <Zap size={14} strokeWidth={2.3} />
          </span>
          <span className="jb-kicker text-arena-primary">
            {t("hero.nextMatch")}
          </span>
          <span
            className="size-1.5 rounded-full bg-arena-primary"
            style={{ animation: "jb-pulse 2s infinite" }}
          />
        </div>
        <div className="flex items-center gap-2">
          {hasMultiple && (
            <span className="jb-stat-value rounded-lg border border-arena-border bg-arena-bg/50 px-2.5 py-1 text-[11px] text-arena-text-sec">
              {position}/{total}
            </span>
          )}
          {event.recurrenceGroupId && <RecurringBadge />}
          <EventStatusBadge status={event.status} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        {hasMultiple && (
          <button
            aria-label={t("hero.prevEvent")}
            className="press grid size-10 shrink-0 place-items-center rounded-xl border border-arena-border bg-arena-bg/50 text-arena-text-sec transition-colors hover:border-arena-primary/40 hover:text-arena-primary"
            onClick={onPrev}
            type="button"
          >
            <ChevronLeft size={18} strokeWidth={2.5} />
          </button>
        )}

        <Link
          className="min-w-0 flex-1 text-inherit no-underline"
          href={`/arena/events/${event.id}`}
        >
          <h2 className="jb-font-esports mb-3 truncate text-xl font-black italic leading-tight text-arena-text md:text-2xl">
            {event.title}
          </h2>

          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {[
              { Icon: Calendar, label: date },
              { Icon: Clock, label: time },
              { Icon: MapPin, label: event.location },
            ]
              .filter(item => Boolean(item.label))
              .map(({ Icon, label }) => (
                <span className="flex items-center gap-1.5" key={label}>
                  <Icon size={13} className="text-arena-primary/80" />
                  <span className="text-xs font-semibold text-arena-text-sec">
                    {label}
                  </span>
                </span>
              ))}
          </div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <div className="flex -space-x-1.5">
              {confirmed.slice(0, 6).map(p => (
                <JbAvatar
                  className="ring-2 ring-arena-surface-el"
                  id={p.id}
                  key={p.id}
                  name={p.name}
                  size={30}
                />
              ))}
              {confirmed.length > 6 && (
                <span className="grid size-[30px] place-items-center rounded-full border border-arena-border bg-arena-surface-el text-[10px] font-bold text-arena-text-muted ring-2 ring-arena-surface-el">
                  +{confirmed.length - 6}
                </span>
              )}
            </div>
            <span className="jb-font-esports inline-flex items-center gap-1 rounded-xl bg-arena-primary px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-arena-bg shadow-[0_0_18px_rgba(124,255,79,0.22)]">
              {t("hero.view")}
              <ChevronRight size={14} strokeWidth={2.6} />
            </span>
          </div>
        </Link>

        {hasMultiple && (
          <button
            aria-label={t("hero.nextEvent")}
            className="press grid size-10 shrink-0 place-items-center rounded-xl border border-arena-border bg-arena-bg/50 text-arena-text-sec transition-colors hover:border-arena-primary/40 hover:text-arena-primary"
            onClick={onNext}
            type="button"
          >
            <ChevronRight size={18} strokeWidth={2.5} />
          </button>
        )}
      </div>
    </div>
  );
}

function HeroStats({
  eventId,
  upcomingCount,
  pastCount,
}: {
  eventId: number;
  upcomingCount: number;
  pastCount: number;
}) {
  const t = useTranslations("arenaEvents");
  const { confirmed, reserves, pending, isLoading } =
    useEventAttendance(eventId);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <ArenaStatTile
        variant="esports"
        jbIcon="callup"
        highlighted={!isLoading}
        value={isLoading ? "…" : confirmed.length}
        label={t("stats.confirmed")}
      />
      <ArenaStatTile
        variant="esports"
        jbIcon="reserves"
        tone="warning"
        value={isLoading ? "…" : reserves.length}
        label={t("stats.reserves")}
      />
      <ArenaStatTile
        variant="esports"
        jbIcon="stopwatch"
        tone="neutral"
        value={isLoading ? "…" : pending.length}
        label={t("stats.pending")}
      />
      <ArenaStatTile
        variant="esports"
        jbIcon="pitch"
        tone="info"
        value={upcomingCount}
        label={t("stats.total")}
      />
      <ArenaStatTile
        variant="esports"
        jbIcon="trophy"
        tone="highlight"
        value={pastCount}
        label={t("stats.pastCount")}
      />
    </div>
  );
}

function EventsListSkeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      <div className="jb-hero-card h-44 animate-pulse" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[0, 1, 2, 3, 4].map(i => (
          <div className="jb-card h-28 animate-pulse" key={`hero-stat-${i}`} />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map(i => (
          <div className="jb-card h-36 animate-pulse" key={`row-${i}`} />
        ))}
      </div>
    </div>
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
  const tSquad = useTranslations("arenaSquad");
  const router = useRouter();
  const [sheet, setSheet] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [deckTab, setDeckTab] = useState<EventsDeckTab>("thisWeek");
  const [view, setView] = useState<EventsViewMode>(initialView);
  const [fallbackWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 }).toISOString(),
  );
  const resolvedWeekStart = initialWeekStart ?? fallbackWeekStart;
  const queryClient = useQueryClient();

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

  const hasContent = sourceEvents.length > 0;
  const eventsViewState = deriveQueryViewState({
    hasData: hasContent,
    isInitialLoading:
      Boolean(activeTeamId) && eventsLoading && fallbackEvents.length === 0,
    isFetching: Boolean(activeTeamId) && (eventsLoading || eventsRefetching),
    error: activeTeamId ? eventsError : null,
  });

  const { upcoming: visibleUpcoming, past: visiblePast } = useMemo(
    () => partitionEventsByDate(sourceEvents, new Date()),
    [sourceEvents],
  );

  const safeIndex = visibleUpcoming[activeIndex] ? activeIndex : 0;
  const featured = visibleUpcoming[safeIndex] ?? null;
  const weekEvents = visibleUpcoming.filter((_, i) => i !== safeIndex);
  const total = visibleUpcoming.length;

  const goTo = (direction: -1 | 1) => {
    if (total <= 1) return;
    setActiveIndex(current => {
      const next = current + direction;
      if (next < 0) return total - 1;
      if (next >= total) return 0;
      return next;
    });
  };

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
        <div className="jb-page-inner space-y-5 pb-20">
          <header className="jb-topbar flex-wrap">
            <div>
              <div className="jb-kicker">{t("kicker")}</div>
              <h1 className="jb-title">{t("title")}</h1>
            </div>

            <div className="flex items-center gap-2">
              <fieldset
                aria-label={tSquad("view.label")}
                className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-arena-border bg-arena-surface p-1 md:min-h-10"
              >
                <button
                  type="button"
                  aria-pressed={view === "list"}
                  onClick={() => switchView("list")}
                  className={cn(
                    "press inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors md:min-h-9",
                    view === "list"
                      ? "bg-arena-primary text-arena-bg"
                      : "text-arena-text-sec hover:text-arena-text",
                  )}
                >
                  <List size={14} strokeWidth={2.2} aria-hidden="true" />
                  <span>{tSquad("view.list")}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={view === "calendar"}
                  onClick={() => switchView("calendar")}
                  className={cn(
                    "press inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors md:min-h-9",
                    view === "calendar"
                      ? "bg-arena-primary text-arena-bg"
                      : "text-arena-text-sec hover:text-arena-text",
                  )}
                >
                  <Calendar size={14} strokeWidth={2.2} aria-hidden="true" />
                  <span>{t("actions.viewCalendar")}</span>
                </button>
              </fieldset>
              {canCreateEvent && (
                <Cta
                  variant="primary"
                  size="sm"
                  className="h-11 md:h-10"
                  onClick={() => setSheet(true)}
                >
                  <Plus size={14} strokeWidth={2.8} />
                  <span>{t("actions.create")}</span>
                </Cta>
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
          ) : (
            <>
              {featured ? (
                <>
                  <HeroCard
                    event={featured}
                    position={safeIndex + 1}
                    total={total}
                    onPrev={() => goTo(-1)}
                    onNext={() => goTo(1)}
                  />
                  <HeroStats
                    eventId={featured.id}
                    upcomingCount={visibleUpcoming.length}
                    pastCount={visiblePast.length}
                  />
                </>
              ) : (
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
              )}

              {/* Lower Esports Tabbed Schedule Deck */}
              <section className="jb-esports-panel">
                <div
                  role="tablist"
                  className="flex items-center justify-center gap-2 overflow-x-auto border-b border-dashed border-arena-border/80 px-4 pt-2 scrollbar-none"
                >
                  {(
                    [
                      {
                        id: "thisWeek",
                        label: `${t("tabs.thisWeek")} (${weekEvents.length})`,
                      },
                      {
                        id: "past",
                        label: `${t("tabs.past")} (${visiblePast.length})`,
                      },
                    ] as const
                  ).map(tab => {
                    const active = deckTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        data-active={active}
                        onClick={() => setDeckTab(tab.id)}
                        className={cn(
                          "jb-tab-underline px-5 py-3.5 text-[13px] tracking-wide whitespace-nowrap",
                          active
                            ? "text-arena-text"
                            : "text-arena-text-muted hover:text-arena-text-sec",
                        )}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 sm:p-6">
                  {deckTab === "thisWeek" ? (
                    weekEvents.length > 0 ? (
                      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                        {weekEvents.map(event => (
                          <EventTierCard key={event.id} event={event} />
                        ))}
                      </div>
                    ) : (
                      <div className="jb-card px-4 py-10 text-center text-sm text-arena-text-muted">
                        {t("sections.noWeekEvents")}
                      </div>
                    )
                  ) : visiblePast.length > 0 ? (
                    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {visiblePast.slice(0, 12).map(event => (
                        <EventTierCard key={event.id} event={event} />
                      ))}
                    </div>
                  ) : (
                    <div className="jb-card px-4 py-10 text-center text-sm text-arena-text-muted">
                      {t("empty.noPast")}
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </div>
      </motion.div>
    </>
  );
}
