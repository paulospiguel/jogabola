"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BarChart3,
  Calendar,
  CalendarPlus,
  History,
  Plus,
  ScanLine,
  Share2,
  Shield,
  Sparkles,
  Timer,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { AddPlayerSheet } from "@/components/arena/add-player-sheet";
import { CreateEventSheet } from "@/components/arena/create-event-sheet";
import { CreateTeamSheet } from "@/components/arena/create-team-sheet";
import { Cta } from "@/components/arena/cta";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { PendingTransferCards } from "@/components/arena/pending-transfer-card";
import {
  ArenaQueryError,
  deriveQueryViewState,
} from "@/components/arena/query-state";
import { useTeamGate } from "@/components/arena/team-gate-context";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { PAYMENT_STATUS } from "@/constants/payments";
import { useArenaTask } from "@/hooks/use-arena-task";
import { useDashboardData } from "@/hooks/use-dashboard";
import { useEventAttendance } from "@/hooks/use-event-attendance";
import { usePayments } from "@/hooks/use-payments";
import { FEATURES } from "@/lib/features";
import {
  buildDashboardViewModel,
  type CockpitAction,
} from "../_utils/dashboard-cockpit";
import {
  computePaymentsPulse,
  computeSquadPulse,
} from "../_utils/dashboard-panorama";
import { DashboardMatchdayHero } from "./dashboard-matchday-hero";
import {
  type DashboardActivityItem,
  type DashboardClubContext,
  DashboardNoticesActivityCard,
  DashboardPanoramaBento,
} from "./dashboard-panorama-bento";
import { DashboardSkeleton } from "./dashboard-skeleton";

interface ArenaDashboardProps {
  userId: string;
}

type SheetType = "create-event" | "add-player" | "create-team" | null;

function CockpitActionButton({
  action,
  onOpenSheet,
  variant,
}: {
  action: CockpitAction;
  onOpenSheet: (sheet: SheetType) => void;
  variant: "primary" | "secondary";
}) {
  const t = useTranslations("arenaDashboard");
  const tNav = useTranslations("arenaNav");

  if (action.type === "create-event") {
    return (
      <Cta
        variant={variant}
        size="sm"
        onClick={() => onOpenSheet("create-event")}
      >
        <Plus size={14} strokeWidth={2.6} />
        {t("cockpit.createEvent")}
      </Cta>
    );
  }
  if (action.type === "add-player") {
    return (
      <Cta
        variant={variant}
        size="sm"
        onClick={() => onOpenSheet("add-player")}
      >
        <Users size={14} />
        {t("cockpit.addPlayer")}
      </Cta>
    );
  }
  if (action.type === "view-squad") {
    return (
      <Link href="/arena/squads" className="jb-action press">
        <Users size={14} />
        {t("cockpit.viewSquad")}
      </Link>
    );
  }
  return (
    <button
      type="button"
      disabled
      aria-disabled="true"
      title={`${t("cockpit.openTimer")} · ${tNav("soon")}`}
      className="jb-action cursor-not-allowed opacity-45"
    >
      <Timer size={14} />
      {t("cockpit.openTimer")}
    </button>
  );
}

export function ArenaDashboard({ userId }: ArenaDashboardProps) {
  const t = useTranslations("arenaDashboard");
  const tNav = useTranslations("arenaNav");
  const tProfileDash = useTranslations("profileDashboard");
  const tOnboarding = useTranslations("onboarding");
  const tPlayerProfile = useTranslations("playerProfile");
  const tSelfAssessment = useTranslations("selfAssessment");
  const tTimer = useTranslations("timer");
  const { role } = useTeamGate();
  const trackDashboard = useArenaTask("dashboard");
  const [sheet, setSheet] = useState<SheetType>(null);
  const queryClient = useQueryClient();
  const router = useRouter();

  const {
    activeTeamId,
    myTeams,
    activeTeam: activeTeamAccess,
    activeTeamCan,
    events,
    squad,
    eventsState,
    squadState,
    teamsLoading,
  } = useDashboardData();

  const canCreateEvent = activeTeamCan("events.manage");
  const canAddPlayer = activeTeamCan("roster.manage");
  const canManagePayments = activeTeamCan("payments.manage");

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

  const activeEvent = viewModel.activeEvent ?? null;
  const {
    confirmed: eventConfirmed,
    confirmedCount,
    error: attendanceError,
    pending: eventPending,
    isLoading: eventAttendanceLoading,
  } = useEventAttendance(activeEvent?.id ?? 0);

  const pendingResponsesCount = eventPending.filter(
    p => p.status === ATTENDANCE_STATUS.PENDING,
  ).length;
  const pendingPaymentsCount = canManagePayments
    ? eventConfirmed.filter(p => p.paymentStatus === PAYMENT_STATUS.PENDING)
        .length
    : 0;
  const activeTeam = myTeams.find(
    (team: { id: number }) => team.id === activeTeamId,
  );

  const { payments } = usePayments();

  const { data: myClubs = [] } = useQuery({
    queryKey: ["dashboard", "clubs"],
    enabled: !!activeTeamId,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const { listMyClubs } = await import("@/actions/clubs.actions");
      const res = await listMyClubs({});
      return res.success ? res.data : [];
    },
  });

  const { data: eventNotices = [] } = useQuery({
    queryKey: ["dashboard", "event-notices", activeEvent?.id ?? null],
    enabled: Boolean(activeEvent?.id),
    staleTime: 1000 * 60 * 2,
    queryFn: async () => {
      if (!activeEvent?.id) return [];
      const { getEventNotices } = await import("@/actions/notices.actions");
      const res = await getEventNotices(activeEvent.id);
      return res.success ? res.data : [];
    },
  });

  const { data: recentNotifications = [] } = useQuery({
    queryKey: ["dashboard", "recent-notifications"],
    enabled: !!activeTeamId,
    staleTime: 1000 * 60 * 2,
    queryFn: async () => {
      const { getNotifications } = await import(
        "@/actions/notifications.actions"
      );
      const res = await getNotifications();
      return res.success ? res.data.slice(0, 3) : [];
    },
  });

  const squadPulse = computeSquadPulse(squad);
  const paymentsPulse = computePaymentsPulse(payments);

  const matchedClub = activeTeam?.clubId
    ? (myClubs.find(c => c.id === activeTeam.clubId) ?? null)
    : (myClubs[0] ?? null);

  const clubContext: DashboardClubContext | null = matchedClub
    ? {
        id: matchedClub.id,
        name: matchedClub.name,
        teamsCount: matchedClub.ownedTeams.length,
        seasonName: null,
      }
    : null;

  const latestNotice = eventNotices[0]
    ? {
        id: eventNotices[0].id,
        message: eventNotices[0].message,
        createdAt: eventNotices[0].createdAt,
      }
    : null;

  const activities: DashboardActivityItem[] = [];
  for (const notif of recentNotifications.slice(0, 2)) {
    activities.push({
      id: `notif-${notif.id}`,
      kind: "notification",
      text: notif.title || notif.message,
      href: "/arena/notifications",
    });
  }
  if (activities.length < 2 && pendingResponsesCount > 0 && activeEvent) {
    activities.push({
      id: "pending-responses",
      kind: "attendance",
      text: t("pending.responses", { count: pendingResponsesCount }),
      href: `/arena/events/${activeEvent.id}`,
    });
  }
  if (
    activities.length < 2 &&
    canManagePayments &&
    (paymentsPulse.awaitingValidationCount > 0 || pendingPaymentsCount > 0)
  ) {
    activities.push({
      id: "pending-payments",
      kind: "payment",
      text: t("pending.payments", {
        count:
          paymentsPulse.awaitingValidationCount > 0
            ? paymentsPulse.awaitingValidationCount
            : pendingPaymentsCount,
      }),
      href: "/arena/payments",
    });
  }
  if (activities.length < 2 && squadPulse.unverified > 0) {
    activities.push({
      id: "unverified-squad",
      kind: "squad",
      text: t("panorama.notices.unverifiedAthletes", {
        count: squadPulse.unverified,
      }),
      href: "/arena/squads",
    });
  }

  const createTeamSheet =
    sheet === "create-team" ? (
      <CreateTeamSheet onClose={() => setSheet(null)} />
    ) : null;

  if (
    teamsLoading ||
    (!activeTeamId && myTeams.length > 0) ||
    (activeTeamId &&
      activeTeam &&
      (eventsState.isInitialLoading || squadState.isInitialLoading))
  ) {
    return (
      <>
        {createTeamSheet}
        <DashboardSkeleton />
      </>
    );
  }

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
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-arena-primary/40 arena-light:border-transparent bg-arena-primary/12 text-arena-primary">
                      <Shield className="size-6" strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <h1 className="jb-font-esports text-2xl font-extrabold leading-tight text-arena-text">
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
                      className="press inline-flex min-h-11 items-center gap-2 rounded-xl bg-arena-primary px-4 text-sm font-bold text-arena-on-primary transition-all hover:bg-arena-primary/90"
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
                <h2 className="jb-font-esports px-1 text-base font-extrabold text-arena-text">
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
                      <div className="jb-font-esports text-[15px] font-extrabold text-arena-text">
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
                      <div className="jb-font-esports text-[15px] font-extrabold text-arena-text">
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
                      <div className="jb-font-esports text-[15px] font-extrabold text-arena-text">
                        {tNav("simulator")}
                      </div>
                      <div className="mt-0.5 text-xs text-arena-text-sec">
                        {t("sections.simulatorSub")}
                      </div>
                    </div>
                  </Link>

                  <div
                    aria-disabled="true"
                    className="jb-tier-card jb-tier-info flex min-h-[128px] cursor-not-allowed flex-col justify-between gap-4 p-4 opacity-50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex size-11 items-center justify-center rounded-xl border border-arena-info/35 bg-arena-info/12 text-arena-info">
                        <Timer size={20} strokeWidth={1.9} />
                      </span>
                      <span className="rounded-full border border-arena-border bg-arena-surface-el px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-arena-text-muted">
                        {tNav("soon")}
                      </span>
                    </div>
                    <div>
                      <div className="jb-font-esports text-[15px] font-extrabold text-arena-text">
                        {tNav("timer")}
                      </div>
                      <div className="mt-0.5 text-xs text-arena-text-sec">
                        {tTimer("match.timeline.emptyDescription")}
                      </div>
                    </div>
                  </div>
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
              <h1 className="jb-font-esports text-xl font-extrabold text-arena-text">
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

  const eventsViewState = deriveQueryViewState({
    hasData: viewModel.showMetrics,
    isInitialLoading: eventsState.isInitialLoading,
    isFetching: eventsState.isFetching,
    error: eventsState.error,
  });

  const cockpitActions = viewModel.actions;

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
        <div className="jb-page-inner mx-auto max-w-2xl space-y-2.5 pt-2 pb-24 lg:max-w-6xl lg:space-y-5 lg:pt-4">
          <h1 className="sr-only">{activeTeam.name}</h1>

          <PendingTransferCards />

          {/* 1. Compact Quick Actions Pill Strip */}
          <section
            aria-label={t("quickActions.label")}
            className="grid grid-cols-3 gap-2 lg:max-w-md"
          >
            {canCreateEvent ? (
              <button
                type="button"
                onClick={() => setSheet("create-event")}
                className="press flex h-11 items-center justify-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-2 text-xs font-bold text-arena-text shadow-2xs transition-colors hover:border-arena-primary/50"
              >
                <CalendarPlus
                  size={14}
                  strokeWidth={2}
                  className="shrink-0 text-arena-text"
                  aria-hidden="true"
                />
                <span className="truncate">{t("actions.event")}</span>
              </button>
            ) : (
              <Link
                href="/arena/events"
                className="press flex h-11 items-center justify-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-2 text-xs font-bold text-arena-text shadow-2xs transition-colors hover:border-arena-primary/50"
              >
                <Calendar
                  size={14}
                  strokeWidth={2}
                  className="shrink-0 text-arena-text"
                  aria-hidden="true"
                />
                <span className="truncate">{tNav("events")}</span>
              </Link>
            )}

            {canAddPlayer ? (
              <button
                type="button"
                onClick={() => setSheet("add-player")}
                className="press flex h-11 items-center justify-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-2 text-xs font-bold text-arena-text shadow-2xs transition-colors hover:border-arena-primary/50"
              >
                <UserPlus
                  size={14}
                  strokeWidth={2}
                  className="shrink-0 text-arena-text"
                  aria-hidden="true"
                />
                <span className="truncate">{t("actions.athlete")}</span>
              </button>
            ) : (
              <Link
                href="/arena/squads"
                className="press flex h-11 items-center justify-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-2 text-xs font-bold text-arena-text shadow-2xs transition-colors hover:border-arena-primary/50"
              >
                <Users
                  size={14}
                  strokeWidth={2}
                  className="shrink-0 text-arena-text"
                  aria-hidden="true"
                />
                <span className="truncate">{tNav("squad")}</span>
              </Link>
            )}

            <Link
              href="/arena/team"
              className="press flex h-11 items-center justify-center gap-1.5 rounded-xl border border-arena-border bg-arena-surface px-2 text-xs font-bold text-arena-text shadow-2xs transition-colors hover:border-arena-primary/50"
            >
              <Shield
                size={14}
                strokeWidth={2}
                className="shrink-0 text-arena-text"
                aria-hidden="true"
              />
              <span className="truncate">{t("quickActions.team")}</span>
            </Link>
          </section>

          {/* Main Panoramic Grid (Mobile 1-col stacked, Desktop 12-col cockpit) */}
          <div className="space-y-2.5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-5 lg:space-y-0">
            <div className="space-y-2.5 lg:col-span-7 lg:space-y-5">
              {/* 2. Featured Next Event Midnight Hero */}
              <section aria-label={t("hero.nextMatch")}>
                {eventsViewState.status === "error" ? (
                  <ArenaQueryError
                    title={t("cockpit.eventsErrorTitle")}
                    description={t("cockpit.eventsErrorDescription")}
                    retryLabel={t("cockpit.retry")}
                    onRetry={eventsState.refetch}
                    isRetrying={eventsState.isFetching}
                  />
                ) : viewModel.showMetrics && activeEvent ? (
                  <DashboardMatchdayHero
                    event={activeEvent}
                    confirmed={
                      eventAttendanceLoading || attendanceError
                        ? activeEvent.confirmed
                        : confirmedCount
                    }
                    pending={pendingResponsesCount}
                    avatars={eventConfirmed}
                    canManage={activeTeamCan("attendance.manage")}
                    onOpen={id => {
                      trackDashboard("first_action");
                      router.push(`/arena/events/${id}`);
                    }}
                  />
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
                        </div>
                      )
                    }
                  />
                )}
              </section>

              {/* 4. Notices & Recent Activity (Desktop stays under hero; Mobile renders below Bento) */}
              <div className="hidden lg:block">
                <DashboardNoticesActivityCard
                  latestNotice={latestNotice}
                  activeEventId={activeEvent?.id ?? null}
                  activities={activities}
                />
              </div>
            </div>

            <div className="space-y-2.5 lg:col-span-5 lg:space-y-5">
              {/* 3. Panoramic 2x2 Bento Grid */}
              <DashboardPanoramaBento
                squadPulse={squadPulse}
                paymentsPulse={paymentsPulse}
                canManagePayments={canManagePayments}
                club={clubContext}
                secondaryEvents={viewModel.secondaryEvents}
              />

              {/* 4. Notices & Recent Activity (Mobile) */}
              <div className="lg:hidden">
                <DashboardNoticesActivityCard
                  latestNotice={latestNotice}
                  activeEventId={activeEvent?.id ?? null}
                  activities={activities}
                />
              </div>

              {/* 5. Compact Secondary Navigation Chips */}
              {(FEATURES.rankings || FEATURES.seasonHistory) && (
                <nav
                  aria-label={t("sections.discover")}
                  className="flex flex-wrap items-center justify-center gap-2 pt-0.5 lg:justify-start"
                >
                  {FEATURES.rankings && (
                    <Link
                      href="/arena/rankings"
                      className="press inline-flex min-h-9 items-center gap-1.5 rounded-full border border-arena-border bg-arena-surface px-3 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/50"
                    >
                      <BarChart3 size={13} strokeWidth={2} aria-hidden="true" />
                      <span>{t("sections.rankings")}</span>
                    </Link>
                  )}
                  {FEATURES.seasonHistory && (
                    <Link
                      href="/arena/history"
                      className="press inline-flex min-h-9 items-center gap-1.5 rounded-full border border-arena-border bg-arena-surface px-3 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/50"
                    >
                      <History size={13} strokeWidth={2} aria-hidden="true" />
                      <span>{t("sections.historical")}</span>
                    </Link>
                  )}
                </nav>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
