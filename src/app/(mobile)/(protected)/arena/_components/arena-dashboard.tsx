"use client";

import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Activity,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  History,
  MapPin,
  Plus,
  ScanLine,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { AddPlayerSheet } from "@/components/arena/add-player-sheet";
import { JbAvatar } from "@/components/arena/avatar";
import { CreateEventSheet } from "@/components/arena/create-event-sheet";
import { CreateTeamSheet } from "@/components/arena/create-team-sheet";
import { Cta } from "@/components/arena/cta";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { PendingTransferCards } from "@/components/arena/pending-transfer-card";
import { ArenaPlayerCard } from "@/components/arena/player-card";
import {
  ArenaQueryError,
  deriveQueryViewState,
} from "@/components/arena/query-state";
import { ArenaStatTile } from "@/components/arena/stat-tile";
import { useTeamGate } from "@/components/arena/team-gate-context";
import { JbIcon } from "@/components/icons/jb/jb-icon";
import { useArenaTask } from "@/hooks/use-arena-task";
import { useDashboardData } from "@/hooks/use-dashboard";
import { useEventAttendance } from "@/hooks/use-event-attendance";
import { FEATURES } from "@/lib/features";
import { cn } from "@/lib/utils";
import { useArenaTheme } from "@/providers/arena-theme";
import type { EventStatus } from "@/types/events";
import {
  buildDashboardViewModel,
  type CockpitAction,
} from "../_utils/dashboard-cockpit";
import { DashboardSkeleton } from "./dashboard-skeleton";

interface ArenaDashboardProps {
  userId: string;
}

type SheetType = "create-event" | "add-player" | "create-team" | null;
type DeckTab = "squad" | "week" | "discover";

const EVENT_STATUS_CONFIG: Record<
  EventStatus,
  { className: string; label: string }
> = {
  scheduled: {
    className: "border-arena-info/30 bg-arena-info/12 text-arena-info",
    label: "status.scheduled",
  },
  confirmed: {
    className: "border-arena-success/30 bg-arena-success/12 text-arena-success",
    label: "status.confirmed",
  },
  cancelled: {
    className: "border-arena-danger/30 bg-arena-danger/12 text-arena-danger",
    label: "status.cancelled",
  },
};

function EventStatusBadge({ status }: { status: EventStatus }) {
  const t = useTranslations("arenaEvents");
  const config = EVENT_STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-lg border px-2 py-[3px] text-[10px] font-bold uppercase leading-none tracking-wider ${config.className}`}
    >
      {t(config.label)}
    </span>
  );
}

function CockpitActionButton({
  action,
  variant,
  onOpenSheet,
}: {
  action: CockpitAction;
  variant: "primary" | "secondary";
  onOpenSheet: (sheet: "create-event" | "add-player") => void;
}) {
  const t = useTranslations("arenaDashboard");
  const router = useRouter();

  switch (action.type) {
    case "create-event":
      return (
        <Cta
          variant={variant}
          size="md"
          onClick={() => onOpenSheet("create-event")}
        >
          <Plus size={15} />
          {t("cockpit.createEvent")}
        </Cta>
      );
    case "add-player":
      return (
        <Cta
          variant={variant}
          size="md"
          onClick={() => onOpenSheet("add-player")}
        >
          <Users size={15} />
          {t("cockpit.addPlayer")}
        </Cta>
      );
    case "view-squad":
      return (
        <Cta
          variant={variant}
          size="md"
          onClick={() => router.push("/arena/squads")}
        >
          <Users size={15} />
          {t("cockpit.viewSquad")}
        </Cta>
      );
    case "view-event":
      return (
        <Cta
          variant={variant}
          size="md"
          onClick={() => router.push(`/arena/events/${action.eventId}`)}
        >
          <Calendar size={15} />
          {t("hero.view")}
        </Cta>
      );
  }
}

export function ArenaDashboard({ userId }: ArenaDashboardProps) {
  const t = useTranslations("arenaDashboard");
  const tNav = useTranslations("arenaNav");
  const tProfileDash = useTranslations("profilePage.dashboard");
  const tOnboarding = useTranslations("onboarding");
  const tPlayerProfile = useTranslations("playerProfile");
  const tSelfAssessment = useTranslations("arenaSelfAssessment");
  const tTimer = useTranslations("timer");
  const { role } = useTeamGate();
  const { enabled: pilot } = useArenaTheme();
  const trackDashboard = useArenaTask("dashboard");
  const [sheet, setSheet] = useState<SheetType>(null);
  const [activeEventIndex, setActiveEventIndex] = useState(0);
  const [deckTab, setDeckTab] = useState<DeckTab>("squad");
  const queryClient = useQueryClient();

  const {
    activeTeamId,
    myTeams,
    activeTeam: activeTeamAccess,
    activeTeamCan,
    events,
    squad,
    eventsState,
    squadState,
  } = useDashboardData();

  const canCreateEvent = activeTeamCan("events.manage");
  const canAddPlayer = activeTeamCan("roster.manage");
  const showStaff = Boolean(
    activeTeamAccess &&
      (activeTeamAccess.isOwner || activeTeamAccess.staffTitle !== null),
  );

  const now = new Date();
  const viewModel = buildDashboardViewModel({
    hasTeam: !!activeTeamId,
    access: activeTeamAccess,
    events,
    squadCount: squad.length,
    now,
    isDiscoverFeatureActive: FEATURES.rankings || FEATURES.seasonHistory,
    hasDiscoverContent: FEATURES.rankings || FEATURES.seasonHistory,
  });

  const carouselEvents = viewModel.activeEvent
    ? [viewModel.activeEvent, ...viewModel.secondaryEvents]
    : [];

  const resolvedEventIndex = carouselEvents[activeEventIndex]
    ? activeEventIndex
    : 0;
  const activeEvent = carouselEvents[resolvedEventIndex] ?? null;
  const hasMultipleEvents = carouselEvents.length > 1;
  const eventPosition = activeEvent ? resolvedEventIndex + 1 : 0;
  const {
    confirmed: eventConfirmed,
    reserves: eventReserves,
    pending: eventPending,
    isLoading: eventAttendanceLoading,
  } = useEventAttendance(activeEvent?.id ?? 0);

  const goToEvent = (direction: -1 | 1) => {
    if (carouselEvents.length <= 1) return;
    setActiveEventIndex(current => {
      const next = current + direction;
      if (next < 0) return carouselEvents.length - 1;
      if (next >= carouselEvents.length) return 0;
      return next;
    });
  };

  const activeTeam = myTeams.find(
    (team: { id: number }) => team.id === activeTeamId,
  );

  useEffect(() => {
    setActiveEventIndex(current => {
      if (carouselEvents.length === 0) return 0;
      return current >= carouselEvents.length ? 0 : current;
    });
  }, [carouselEvents.length]);

  const createTeamSheet =
    sheet === "create-team" ? (
      <CreateTeamSheet onClose={() => setSheet(null)} />
    ) : null;

  if (!activeTeamId || !activeTeam) {
    const isAthleteWithoutTeam = role === "athlete" && myTeams.length === 0;

    return (
      <>
        {createTeamSheet}
        {isAthleteWithoutTeam ? (
          <motion.div
            className="jb-page"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
          >
            <div className="jb-page-inner space-y-5 pb-24">
              <PendingTransferCards />

              <section className="jb-hero-card relative overflow-hidden p-5 sm:p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-arena-primary/40 arena-light:border-transparent bg-arena-primary/12 text-arena-primary shadow-[0_0_24px_rgba(124,255,79,0.16)] arena-light:shadow-none">
                      <Shield className="size-6" strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <h1 className="jb-font-esports text-xl font-black italic tracking-tight text-arena-text md:text-2xl">
                        {tProfileDash("noTeams")}
                      </h1>
                      <p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-arena-text-sec">
                        {tOnboarding("roles.athlete.description")}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
                    <Link
                      href="/arena/profile/public"
                      className="press inline-flex min-h-11 items-center gap-2 rounded-xl bg-arena-primary px-4 text-sm font-bold text-arena-on-primary shadow-[0_0_18px_rgba(124,255,79,0.22)] arena-light:shadow-none transition-all hover:bg-arena-primary/90"
                    >
                      <Share2 size={15} strokeWidth={2.2} />
                      {tPlayerProfile("entry.title")}
                    </Link>
                    <Cta
                      onClick={() => setSheet("create-team")}
                      variant="secondary"
                      size="md"
                      className="min-h-11"
                    >
                      <Plus size={15} />
                      {t("noTeam.cta")}
                    </Cta>
                  </div>
                </div>
              </section>

              <section className="space-y-3">
                <h2 className="jb-font-esports px-1 text-base font-extrabold italic text-arena-text">
                  {t("tabs.discover")}
                </h2>

                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  <Link
                    href="/arena/profile/public"
                    className="press jb-tier-card jb-tier-primary flex min-h-[128px] flex-col justify-between gap-4 p-4"
                  >
                    <span className="flex size-11 items-center justify-center rounded-xl border border-arena-primary/35 bg-arena-primary/12 text-arena-primary">
                      <Share2 size={20} strokeWidth={1.9} />
                    </span>
                    <div>
                      <div className="jb-font-esports text-[15px] font-extrabold italic text-arena-text">
                        {tPlayerProfile("settings.publish")}
                      </div>
                      <div className="mt-0.5 text-xs text-arena-text-sec">
                        {tPlayerProfile("entry.sub")}
                      </div>
                    </div>
                  </Link>

                  <Link
                    href="/arena/profile/self-assessment"
                    className="press jb-tier-card jb-tier-highlight flex min-h-[128px] flex-col justify-between gap-4 p-4"
                  >
                    <span className="flex size-11 items-center justify-center rounded-xl border border-arena-highlight/35 bg-arena-highlight/12 text-arena-highlight">
                      <Sparkles size={20} strokeWidth={1.9} />
                    </span>
                    <div>
                      <div className="jb-font-esports text-[15px] font-extrabold italic text-arena-text">
                        {tSelfAssessment("card.title")}
                      </div>
                      <div className="mt-0.5 text-xs text-arena-text-sec">
                        {tSelfAssessment("card.emptySub")}
                      </div>
                    </div>
                  </Link>

                  <Link
                    href="/arena/simulator"
                    className="press jb-tier-card jb-tier-success flex min-h-[128px] flex-col justify-between gap-4 p-4"
                  >
                    <span className="flex size-11 items-center justify-center rounded-xl border border-arena-success/35 bg-arena-success/12 text-arena-success">
                      <ScanLine size={20} strokeWidth={1.9} />
                    </span>
                    <div>
                      <div className="jb-font-esports text-[15px] font-extrabold italic text-arena-text">
                        {tNav("simulator")}
                      </div>
                      <div className="mt-0.5 text-xs text-arena-text-sec">
                        {t("sections.simulatorSub")}
                      </div>
                    </div>
                  </Link>

                  <Link
                    href="/timer"
                    className="press jb-tier-card jb-tier-info flex min-h-[128px] flex-col justify-between gap-4 p-4"
                  >
                    <span className="flex size-11 items-center justify-center rounded-xl border border-arena-info/35 bg-arena-info/12 text-arena-info">
                      <Timer size={20} strokeWidth={1.9} />
                    </span>
                    <div>
                      <div className="jb-font-esports text-[15px] font-extrabold italic text-arena-text">
                        {tNav("timer")}
                      </div>
                      <div className="mt-0.5 text-xs text-arena-text-sec">
                        {tTimer("match.timeline.emptyDescription")}
                      </div>
                    </div>
                  </Link>
                </div>
              </section>
            </div>
          </motion.div>
        ) : (
          <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-arena-bg px-4 text-arena-text-muted">
            <PendingTransferCards className="mb-4 w-full max-w-md" />
            <div className="flex size-16 items-center justify-center rounded-2xl border border-arena-primary/30 bg-arena-primary/10">
              <Shield className="size-8 text-arena-primary" />
            </div>
            <div className="text-center">
              <h1 className="jb-font-esports text-xl font-extrabold italic text-arena-text">
                {t("noTeam.title")}
              </h1>
              <p className="mt-1 text-sm text-arena-text-muted">
                {t("noTeam.description")}
              </p>
            </div>
            <Cta
              onClick={() => setSheet("create-team")}
              variant="primary"
              size="md"
            >
              <Plus size={15} />
              {t("noTeam.cta")}
            </Cta>
          </div>
        )}
      </>
    );
  }

  if (eventsState.isInitialLoading || squadState.isInitialLoading) {
    return (
      <>
        {createTeamSheet}
        <DashboardSkeleton />
      </>
    );
  }

  const eventsViewState = deriveQueryViewState({
    hasData: viewModel.showMetrics,
    isInitialLoading: eventsState.isInitialLoading,
    isFetching: eventsState.isFetching,
    error: eventsState.error,
  });

  const squadViewState = deriveQueryViewState({
    hasData: squad.length > 0,
    isInitialLoading: squadState.isInitialLoading,
    isFetching: squadState.isFetching,
    error: squadState.error,
  });

  const weekEvents = carouselEvents.filter(e => e.id !== activeEvent?.id);
  const cockpitActions = viewModel.actions;
  const showEmptyActions =
    pilot && eventsViewState.status !== "error" && !activeEvent;
  const verifiedSquadCount = squad.filter(member => member.isVerified).length;

  return (
    <>
      {createTeamSheet}
      {sheet === "create-event" && (
        <CreateEventSheet
          onClose={() => setSheet(null)}
          onCreated={() => {
            void queryClient.invalidateQueries({
              queryKey: ["dashboard", "events", activeTeamId],
            });
          }}
          teamId={activeTeamId}
        />
      )}
      {sheet === "add-player" && (
        <AddPlayerSheet
          managerId={userId}
          teamId={activeTeamId}
          onClose={() => setSheet(null)}
        />
      )}

      <motion.div
        className="jb-page"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className="jb-page-inner space-y-5 pb-16">
          {/* ── Top Team Command Bar ── */}
          <header className="jb-topbar flex-wrap">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-arena-primary/40 arena-light:border-transparent bg-arena-primary/12 text-arena-primary shadow-[0_0_24px_rgba(124,255,79,0.16)] arena-light:shadow-none">
                <Shield className="size-6" strokeWidth={2} />
              </div>
              <div>
                <div className="jb-kicker">{t("kicker")}</div>
                <h1 className="jb-title wrap-anywhere">{activeTeam.name}</h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:[&>*]:flex-auto">
              {showStaff && (
                <Link
                  href="/arena/staff"
                  className="press inline-flex min-h-11 justify-center items-center gap-1.5 rounded-[10px] border border-arena-border bg-arena-surface px-3 text-sm font-bold text-arena-text-sec transition-colors hover:border-arena-primary/35 hover:text-arena-primary"
                >
                  <ShieldCheck
                    size={14}
                    strokeWidth={2.2}
                    className="text-arena-primary"
                  />
                  <span>{tNav("staff")}</span>
                </Link>
              )}
              <Link
                href="/timer"
                className="press inline-flex min-h-11 justify-center items-center gap-1.5 rounded-[10px] border border-arena-border bg-arena-surface px-3 text-sm font-bold text-arena-text-sec transition-colors hover:border-arena-primary/35 hover:text-arena-primary"
              >
                <Timer size={14} strokeWidth={2.2} />
                <span>{t("cockpit.openTimer")}</span>
              </Link>
              {canAddPlayer &&
                !(
                  showEmptyActions &&
                  cockpitActions?.secondary.some(
                    action => action.type === "add-player",
                  )
                ) && (
                  <Cta
                    variant="secondary"
                    size="sm"
                    onClick={() => setSheet("add-player")}
                  >
                    <Users size={14} />
                    {t("actions.player")}
                  </Cta>
                )}
              {canCreateEvent &&
                !(
                  showEmptyActions &&
                  cockpitActions?.primary.type === "create-event"
                ) && (
                  <Cta
                    variant="primary"
                    size="sm"
                    onClick={() => setSheet("create-event")}
                  >
                    <Plus size={14} strokeWidth={2.6} />
                    {t("actions.event")}
                  </Cta>
                )}
            </div>
          </header>

          <PendingTransferCards />

          {/* ── Featured Next Match Hero Card ── */}
          <section>
            {eventsViewState.status === "error" ? (
              <ArenaQueryError
                title={t("cockpit.eventsErrorTitle")}
                description={t("cockpit.eventsErrorDescription")}
                retryLabel={t("cockpit.retry")}
                onRetry={eventsState.refetch}
                isRetrying={eventsState.isFetching}
              />
            ) : viewModel.showMetrics && activeEvent ? (
              <div
                className={
                  pilot
                    ? "relative rounded-2xl border border-arena-border bg-arena-surface p-4 sm:p-6"
                    : "jb-hero-card jb-hero-card--live relative overflow-hidden p-5 sm:p-6"
                }
              >
                <div
                  className={
                    pilot
                      ? "mb-3 flex flex-wrap items-center justify-between gap-2"
                      : "mb-3 flex items-start justify-between gap-3"
                  }
                >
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
                    {hasMultipleEvents && (
                      <span className="jb-stat-value rounded-lg border border-arena-border bg-arena-bg/50 px-2.5 py-1 text-[11px] text-arena-text-sec">
                        {eventPosition}/{carouselEvents.length}
                      </span>
                    )}
                    <EventStatusBadge status={activeEvent.status} />
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {hasMultipleEvents && (
                    <button
                      aria-label={t("hero.prevEvent")}
                      className="press grid size-11 shrink-0 place-items-center rounded-xl border border-arena-border bg-arena-bg/50 text-arena-text-sec transition-colors hover:border-arena-primary/40 hover:text-arena-primary"
                      onClick={() => goToEvent(-1)}
                      type="button"
                    >
                      <ChevronLeft size={18} strokeWidth={2.5} />
                    </button>
                  )}

                  <Link
                    className={
                      pilot
                        ? "press min-w-0 flex-1 wrap-anywhere text-inherit no-underline"
                        : "min-w-0 flex-1 text-inherit no-underline"
                    }
                    onNavigate={() => trackDashboard("first_action")}
                    href={`/arena/events/${activeEvent.id}`}
                  >
                    <h2
                      className={
                        pilot
                          ? "jb-font-esports mb-3 text-xl font-bold text-arena-text md:text-2xl"
                          : "jb-font-esports mb-3 truncate text-xl font-black italic tracking-tight text-arena-text md:text-2xl"
                      }
                    >
                      {activeEvent.title}
                    </h2>

                    <div className="flex flex-wrap gap-x-5 gap-y-2">
                      {[
                        { Icon: Calendar, label: activeEvent.date },
                        { Icon: Clock, label: activeEvent.time },
                        { Icon: MapPin, label: activeEvent.location },
                      ].map(({ Icon, label }) => (
                        <span className="flex items-center gap-1.5" key={label}>
                          <Icon size={13} className="text-arena-primary/80" />
                          <span
                            className={
                              pilot
                                ? "text-base font-semibold tabular-nums text-arena-text-sec"
                                : "text-xs font-semibold text-arena-text-sec"
                            }
                          >
                            {label}
                          </span>
                        </span>
                      ))}
                    </div>

                    <div
                      className={
                        pilot
                          ? "mt-4 flex flex-wrap items-center justify-between gap-3"
                          : "mt-5 flex items-center justify-between gap-3"
                      }
                    >
                      <div
                        className={
                          pilot
                            ? "hidden sm:flex sm:-space-x-1.5"
                            : "flex -space-x-1.5"
                        }
                      >
                        {eventConfirmed.slice(0, 6).map(p => (
                          <JbAvatar
                            className="ring-2 ring-arena-surface-el"
                            id={p.id}
                            key={p.id}
                            name={p.name}
                            size={30}
                          />
                        ))}
                      </div>
                      <span
                        className={
                          pilot
                            ? "inline-flex min-h-12 items-center justify-center gap-1 rounded-xl bg-arena-primary px-3 py-2 text-base font-bold text-arena-on-primary"
                            : "jb-font-esports inline-flex items-center gap-1 rounded-xl bg-arena-primary px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-arena-on-primary shadow-[0_0_18px_rgba(124,255,79,0.22)] arena-light:shadow-none"
                        }
                      >
                        {t(pilot ? "hero.openEvent" : "hero.view")}
                        <ChevronRight size={14} strokeWidth={2.6} />
                      </span>
                    </div>
                  </Link>

                  {hasMultipleEvents && (
                    <button
                      aria-label={t("hero.nextEvent")}
                      className="press grid size-11 shrink-0 place-items-center rounded-xl border border-arena-border bg-arena-bg/50 text-arena-text-sec transition-colors hover:border-arena-primary/40 hover:text-arena-primary"
                      onClick={() => goToEvent(1)}
                      type="button"
                    >
                      <ChevronRight size={18} strokeWidth={2.5} />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <ArenaEmptyState
                icon={Calendar}
                title={
                  canCreateEvent
                    ? t("cockpit.noEventManagerTitle")
                    : t("cockpit.noEventMemberTitle")
                }
                description={
                  canCreateEvent
                    ? t("cockpit.noEventManagerDescription")
                    : t("cockpit.noEventMemberDescription")
                }
                action={
                  cockpitActions && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <CockpitActionButton
                        action={cockpitActions.primary}
                        onOpenSheet={setSheet}
                        variant="primary"
                      />
                      {cockpitActions.secondary.map(secondaryAction => (
                        <CockpitActionButton
                          action={secondaryAction}
                          key={secondaryAction.type}
                          onOpenSheet={setSheet}
                          variant="secondary"
                        />
                      ))}
                    </div>
                  )
                }
              />
            )}
          </section>

          {/* ── Middle Esports Statistics Strip (Image 1 6-tile row) ── */}
          <section className="jb-card p-4 sm:p-5">
            <div className="grid gap-4 lg:grid-cols-[200px_1fr] lg:items-center arena-light:lg:grid-cols-1">
              <div className="flex items-start gap-3 lg:flex-col lg:gap-2 arena-light:lg:flex-row arena-light:items-center arena-light:lg:gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border arena-light:border-transparent border-arena-primary/30 bg-arena-primary/12 text-arena-primary">
                  <Activity size={19} strokeWidth={2.2} />
                </span>
                <div>
                  <h2 className="jb-font-esports text-[17px] font-extrabold italic leading-tight text-arena-text">
                    {t("stats.sectionTitle")}
                  </h2>
                  {(!pilot || activeEvent) && (
                    <p className="mt-1 text-[12px] arena-light:text-sm leading-relaxed text-arena-text-muted">
                      {t("stats.sectionSub")}
                    </p>
                  )}
                </div>
              </div>

              <div
                className={cn(
                  "grid gap-2.5",
                  pilot && !activeEvent
                    ? "grid-cols-1 min-[410px]:grid-cols-3 min-[410px]:[&>div]:px-1 jb-team-metrics"
                    : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6",
                )}
              >
                {(!pilot || activeEvent) && (
                  <>
                    <ArenaStatTile
                      variant="emblem"
                      jbIcon="callup"
                      tone="primary"
                      highlighted={Boolean(
                        activeEvent && !eventAttendanceLoading,
                      )}
                      value={
                        !activeEvent
                          ? "—"
                          : eventAttendanceLoading
                            ? "…"
                            : eventConfirmed.length
                      }
                      label={t("stats.confirmed")}
                    />
                    <ArenaStatTile
                      variant="emblem"
                      jbIcon="reserves"
                      tone="warning"
                      value={
                        !activeEvent
                          ? "—"
                          : eventAttendanceLoading
                            ? "…"
                            : eventReserves.length
                      }
                      label={t("stats.reserves")}
                    />
                    <ArenaStatTile
                      variant="emblem"
                      jbIcon="stopwatch"
                      tone="neutral"
                      value={
                        !activeEvent
                          ? "—"
                          : eventAttendanceLoading
                            ? "…"
                            : eventPending.length
                      }
                      label={t("stats.pending")}
                    />
                  </>
                )}
                <ArenaStatTile
                  variant="emblem"
                  jbIcon="squad"
                  tone="info"
                  value={squad.length}
                  label={t("stats.squad")}
                />
                <ArenaStatTile
                  variant="emblem"
                  jbIcon="armband"
                  tone="success"
                  value={verifiedSquadCount}
                  label={t("stats.verified")}
                />
                <ArenaStatTile
                  variant="emblem"
                  jbIcon="pitch"
                  tone="highlight"
                  value={carouselEvents.length}
                  label={t("stats.upcoming")}
                />
              </div>
            </div>
          </section>

          {/* ── Lower Tabbed Deck (Image 1 Player Cards + Schedule + Explore) ── */}
          <section className="jb-esports-panel">
            <div
              role="tablist"
              aria-label={t("kicker")}
              className="flex items-center justify-center gap-2 overflow-x-auto border-b border-dashed arena-light:border-solid arena-light:justify-start arena-light:px-2 arena-light:sm:px-5 border-arena-border/80 px-4 pt-2 scrollbar-none"
            >
              {(
                [
                  { id: "squad", label: t("tabs.squad") },
                  { id: "week", label: t("tabs.week") },
                  { id: "discover", label: t("tabs.discover") },
                ] as const
              ).map(tab => {
                const active = deckTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`dashboard-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls="dashboard-deck-panel"
                    data-active={active}
                    onClick={() => setDeckTab(tab.id)}
                    className={cn(
                      "jb-tab-underline arena-light:px-2 arena-light:sm:px-4 arena-light:text-sm px-5 py-3.5 text-[13px] tracking-wide whitespace-nowrap",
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

            <div
              id="dashboard-deck-panel"
              role="tabpanel"
              aria-labelledby={`dashboard-tab-${deckTab}`}
              className="p-4 sm:p-6"
            >
              {deckTab === "squad" && (
                <div className="space-y-4">
                  {squadViewState.status === "error" ? (
                    <ArenaQueryError
                      title={t("cockpit.squadErrorTitle")}
                      description={t("cockpit.squadErrorDescription")}
                      retryLabel={t("cockpit.retry")}
                      onRetry={squadState.refetch}
                      isRetrying={squadState.isFetching}
                    />
                  ) : squad.length > 0 ? (
                    <>
                      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
                        {squad.slice(0, 8).map((player, index) => (
                          <ArenaPlayerCard
                            key={player.id}
                            player={player}
                            index={index}
                          />
                        ))}
                      </div>
                      <div className="flex justify-center pt-2">
                        <Link
                          className="press jb-action px-6"
                          href="/arena/squads"
                        >
                          {t("sections.viewFullSquad")}
                          <ChevronRight size={15} />
                        </Link>
                      </div>
                    </>
                  ) : (
                    <div className="jb-card arena-light:border-none arena-light:shadow-none! px-4 py-10 text-center text-sm text-arena-text-muted">
                      {t("sections.noSquad")}
                    </div>
                  )}
                </div>
              )}

              {deckTab === "week" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="jb-kicker">{t("sections.thisWeek")}</span>
                    <Link
                      href="/arena/events"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-arena-info/30 bg-arena-info/10 px-3 py-1.5 text-xs font-bold text-arena-info transition-colors hover:bg-arena-info/20"
                    >
                      <Calendar size={13} />
                      {t("sections.viewCalendar")}
                    </Link>
                  </div>

                  {weekEvents.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {weekEvents.map(e => {
                        const isGame =
                          e.type === "match" || e.type === "partida";
                        return (
                          <Link
                            key={e.id}
                            href={`/arena/events/${e.id}`}
                            className={cn(
                              "press jb-tier-card flex flex-col justify-between gap-4 p-4",
                              isGame ? "jb-tier-primary" : "jb-tier-info",
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={cn(
                                  "flex size-10 items-center justify-center rounded-xl border",
                                  isGame
                                    ? "border-arena-primary/35 bg-arena-primary/12 text-arena-primary"
                                    : "border-arena-info/35 bg-arena-info/12 text-arena-info",
                                )}
                              >
                                <JbIcon
                                  name={isGame ? "ball" : "tactics"}
                                  size={20}
                                />
                              </span>
                              <EventStatusBadge status={e.status} />
                            </div>
                            <div>
                              <h3 className="jb-font-esports truncate text-[16px] font-extrabold italic text-arena-text">
                                {e.title}
                              </h3>
                              <p className="mt-1 text-xs font-medium text-arena-text-muted">
                                {e.date} · {e.time}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="jb-card arena-light:border-none arena-light:shadow-none! px-4 py-10 text-center text-sm text-arena-text-muted">
                      {t("sections.noWeekEvents")}
                    </div>
                  )}
                </div>
              )}

              {deckTab === "discover" && (
                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  {FEATURES.clubCalendar && (
                    <Link
                      href="/arena/club"
                      className="press jb-tier-card jb-tier-primary flex flex-col justify-between gap-4 p-4"
                    >
                      <span className="flex size-11 items-center justify-center rounded-xl border border-arena-primary/35 bg-arena-primary/12 text-arena-primary">
                        <Flag size={20} strokeWidth={1.9} />
                      </span>
                      <div>
                        <div className="jb-font-esports text-[15px] font-extrabold italic text-arena-text">
                          {t("sections.club")}
                        </div>
                        <div className="mt-0.5 text-xs text-arena-text-muted">
                          {t("sections.clubSub")}
                        </div>
                      </div>
                    </Link>
                  )}

                  {FEATURES.rankings && (
                    <Link
                      href="/arena/rankings"
                      className="press jb-tier-card jb-tier-highlight flex flex-col justify-between gap-4 p-4"
                    >
                      <span className="flex size-11 items-center justify-center rounded-xl border border-arena-highlight/35 bg-arena-highlight/12 text-arena-highlight">
                        <Trophy size={20} strokeWidth={1.9} />
                      </span>
                      <div>
                        <div className="jb-font-esports text-[15px] font-extrabold italic text-arena-text">
                          {t("sections.rankings")}
                        </div>
                        <div className="mt-0.5 text-xs text-arena-text-muted">
                          {t("sections.rankingsSub")}
                        </div>
                      </div>
                    </Link>
                  )}

                  {FEATURES.seasonHistory && (
                    <Link
                      href="/arena/historical"
                      className="press jb-tier-card jb-tier-info flex flex-col justify-between gap-4 p-4"
                    >
                      <span className="flex size-11 items-center justify-center rounded-xl border border-arena-info/35 bg-arena-info/12 text-arena-info">
                        <History size={20} strokeWidth={1.9} />
                      </span>
                      <div>
                        <div className="jb-font-esports text-[15px] font-extrabold italic text-arena-text">
                          {t("sections.historical")}
                        </div>
                        <div className="mt-0.5 text-xs text-arena-text-muted">
                          {t("sections.historicalSub")}
                        </div>
                      </div>
                    </Link>
                  )}

                  <Link
                    href="/arena/simulator"
                    className="press jb-tier-card jb-tier-success flex flex-col justify-between gap-4 p-4"
                  >
                    <span className="flex size-11 items-center justify-center rounded-xl border border-arena-success/35 bg-arena-success/12 text-arena-success">
                      <ScanLine size={20} strokeWidth={1.9} />
                    </span>
                    <div>
                      <div className="jb-font-esports text-[15px] font-extrabold italic text-arena-text">
                        {tNav("simulator")}
                      </div>
                      <div className="mt-0.5 text-xs text-arena-text-muted">
                        {t("sections.simulatorSub")}
                      </div>
                    </div>
                  </Link>
                </div>
              )}
            </div>
          </section>
        </div>
      </motion.div>
    </>
  );
}
