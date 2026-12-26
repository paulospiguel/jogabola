"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  LayoutGrid,
  List,
  Plus,
  Search,
  Users2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { AddPlayerSheet } from "@/components/arena/add-player-sheet";
import { Cta } from "@/components/arena/cta";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { ArenaPlayerCard } from "@/components/arena/player-card";
import {
  ArenaQueryError,
  deriveQueryViewState,
} from "@/components/arena/query-state";
import { LoadingStatus } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { useTeams } from "@/hooks/use-teams";
import { cn } from "@/lib/utils";
import { useSquadClientState } from "../_hooks/use-squad-client-state";
import {
  groupPlayersBySector,
  summarizeSquadVerification,
} from "../_utils/squad-sectors";
import { SquadEmailSheet } from "./squad-email-sheet";
import { SquadPlayerRow } from "./squad-player-row";

type PositionFilter = "all" | "GK" | "DEF" | "MID" | "FWD";
type ViewMode = "list" | "cards";

const POSITION_FILTERS: readonly PositionFilter[] = [
  "all",
  "GK",
  "DEF",
  "MID",
  "FWD",
] as const;

function SquadListSkeleton() {
  return (
    <>
      <LoadingStatus className="flex justify-center" />
      <div className="space-y-4" aria-hidden="true">
        <Skeleton className="h-28 rounded-2xl" />
        <div className="flex gap-2">
          {[0, 1, 2, 3, 4].map(i => (
            <Skeleton
              key={`pill-skeleton-${i}`}
              className="h-9 w-14 rounded-full"
            />
          ))}
        </div>
        <div className="space-y-2.5">
          {[0, 1, 2, 3, 4].map(i => (
            <Skeleton key={`row-skeleton-${i}`} className="h-16 rounded-2xl" />
          ))}
        </div>
      </div>
    </>
  );
}

export function SquadClient({ userId }: { userId: string }) {
  const t = useTranslations("arenaSquad");
  const tCommon = useTranslations("common");
  const tNav = useTranslations("arenaNav");
  const { activeTeam } = useTeams();
  const [positionFilter, setPositionFilter] = useState<PositionFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("list");

  const showStaffLink = Boolean(
    activeTeam && (activeTeam.isOwner || activeTeam.staffTitle !== null),
  );

  const {
    canManageRoster,
    activeTeamId,
    emailFeedback,
    emailLimit,
    emailMessage,
    emailPlayer,
    emailSubject,
    emailUsage,
    filteredPlayers,
    isSendingEmail,
    openEmail,
    players,
    search,
    sendEmailToPlayer,
    setEmailMessage,
    setEmailPlayer,
    setEmailSubject,
    setSearch,
    setShowAdd,
    showAdd,
    squadState,
  } = useSquadClientState();

  const visiblePlayers = useMemo(() => {
    if (positionFilter === "all") return filteredPlayers;
    return filteredPlayers.filter(p => p.position === positionFilter);
  }, [filteredPlayers, positionFilter]);

  const positionCounts = useMemo(() => {
    const counts: Record<PositionFilter, number> = {
      all: filteredPlayers.length,
      GK: 0,
      DEF: 0,
      MID: 0,
      FWD: 0,
    };
    for (const player of filteredPlayers) {
      const position = player.position;
      if (
        position === "GK" ||
        position === "DEF" ||
        position === "MID" ||
        position === "FWD"
      )
        counts[position] += 1;
    }
    return counts;
  }, [filteredPlayers]);

  const summary = useMemo(() => summarizeSquadVerification(players), [players]);

  const sectorGroups = useMemo(
    () => groupPlayersBySector(visiblePlayers),
    [visiblePlayers],
  );

  const squadViewState = deriveQueryViewState({
    hasData: squadState.players.length > 0,
    isInitialLoading: squadState.isInitialLoading,
    isFetching: squadState.isFetching,
    error: squadState.error,
  });

  const showHeaderAdd = canManageRoster && squadViewState.status !== "empty";

  return (
    <>
      {showAdd && (
        <AddPlayerSheet
          onClose={() => setShowAdd(false)}
          managerId={userId}
          teamId={activeTeamId}
        />
      )}

      {emailPlayer && (
        <SquadEmailSheet
          emailFeedback={emailFeedback}
          emailLimit={emailLimit}
          emailMessage={emailMessage}
          emailPlayer={emailPlayer}
          emailSubject={emailSubject}
          emailUsage={emailUsage}
          isSendingEmail={isSendingEmail}
          onClose={() => setEmailPlayer(null)}
          onEmailMessageChange={setEmailMessage}
          onEmailSubjectChange={setEmailSubject}
          onSend={sendEmailToPlayer}
          t={t}
        />
      )}

      <motion.div
        className="jb-page min-w-0 w-full max-w-full overflow-x-hidden"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className="jb-page-inner mx-auto flex w-full max-w-2xl flex-col gap-4 pb-24 lg:max-w-6xl">
          <header className="flex w-full min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <h1 className="jb-title uppercase tracking-tight">
                {t("title")}
              </h1>
              {squadViewState.status === "success" &&
                squadViewState.isRefreshing && (
                  <LoadingStatus label={tCommon("updating")} />
                )}
            </div>

            {showHeaderAdd && (
              <button
                type="button"
                onClick={() => setShowAdd(true)}
                className="press inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-arena-primary bg-arena-surface px-4 text-sm font-bold text-arena-primary transition-colors hover:bg-arena-primary/10"
              >
                <Plus size={15} strokeWidth={2.6} aria-hidden="true" />
                <span>{t("actions.add")}</span>
              </button>
            )}
          </header>

          {squadViewState.status === "loading" ? (
            <SquadListSkeleton />
          ) : squadViewState.status === "error" ? (
            <ArenaQueryError
              title={t("empty.errorTitle")}
              description={t("empty.errorDescription")}
              retryLabel={t("actions.retry")}
              onRetry={squadState.refetch}
              isRetrying={squadState.isFetching}
            />
          ) : squadViewState.status === "empty" ? (
            <ArenaEmptyState
              icon={Users2}
              title={t("empty.title")}
              description={t("empty.subtitle")}
              action={
                canManageRoster ? (
                  <Cta
                    variant="primary"
                    size="sm"
                    onClick={() => setShowAdd(true)}
                  >
                    <Plus size={14} />
                    {t("actions.addPlayer")}
                  </Cta>
                ) : undefined
              }
            />
          ) : (
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start lg:gap-6">
              <div className="flex flex-col gap-4 lg:sticky lg:top-6">
                {/* Midnight editorial summary + integrated search */}
                <section className="space-y-3 rounded-2xl bg-arena-text p-3.5 text-arena-bg shadow-sm dark:bg-arena-surface-el dark:text-arena-text">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium leading-relaxed">
                      <span className="font-bold">
                        {t("summary.athletes", { count: summary.total })}
                      </span>
                      <span className="mx-1.5 opacity-60">·</span>
                      <span className="opacity-90">
                        {t("summary.verified", { count: summary.verified })}
                      </span>
                      {summary.pending > 0 && (
                        <>
                          <span className="mx-1.5 opacity-60">·</span>
                          <span className="opacity-90">
                            {t("summary.pending", { count: summary.pending })}
                          </span>
                        </>
                      )}
                    </p>

                    {showStaffLink && (
                      <Link
                        href="/arena/staff"
                        className="press inline-flex items-center gap-1 text-xs font-bold text-arena-bg transition-opacity hover:opacity-80 dark:text-arena-primary"
                      >
                        <span>{tNav("staff")}</span>
                        <ArrowRight
                          size={13}
                          strokeWidth={2.4}
                          aria-hidden="true"
                        />
                      </Link>
                    )}
                  </div>

                  <div className="relative flex items-center">
                    <Search
                      size={16}
                      strokeWidth={2}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 text-arena-text-muted"
                    />
                    <input
                      type="text"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder={t("search.placeholder")}
                      aria-label={t("search.placeholder")}
                      className="min-h-11 w-full rounded-xl border border-transparent bg-arena-bg pl-10 pr-10 text-sm font-medium text-arena-text placeholder:text-arena-text-muted focus:border-arena-primary focus:outline-none dark:bg-arena-surface dark:text-arena-text"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch("")}
                        aria-label={t("search.clearSearch")}
                        className="press absolute right-2 flex size-8 items-center justify-center rounded-lg text-arena-text-muted hover:text-arena-text"
                      >
                        <X size={15} strokeWidth={2.2} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </section>

                {/* Position filters (one line, scrolls) + compact view switcher */}
                <div className="flex items-center justify-between gap-2 lg:flex-col lg:items-stretch lg:gap-3">
                  <fieldset
                    aria-label={t("positions.all")}
                    className="-mx-1 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto border-0 px-1 py-0.5 scrollbar-none [mask-image:linear-gradient(to_right,black_calc(100%-1.5rem),transparent)] lg:flex-none"
                  >
                    {POSITION_FILTERS.map(posKey => {
                      const active = positionFilter === posKey;
                      const count = positionCounts[posKey];
                      const label =
                        posKey === "all"
                          ? t("filters.all")
                          : t(`positionShort.${posKey}`);
                      const fullLabel =
                        posKey === "all"
                          ? t("positions.all")
                          : t(`positions.${posKey}`);

                      return (
                        <button
                          key={posKey}
                          type="button"
                          aria-pressed={active}
                          aria-label={t("filters.chipLabel", {
                            position: fullLabel,
                            count,
                          })}
                          onClick={() => setPositionFilter(posKey)}
                          className={cn(
                            "press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full py-1 pr-1.5 pl-3 text-xs font-bold transition-colors",
                            active
                              ? "bg-arena-primary text-arena-on-primary"
                              : "bg-arena-surface-el text-arena-text-sec hover:text-arena-text",
                          )}
                        >
                          <span>{label}</span>
                          <span
                            aria-hidden="true"
                            className={cn(
                              "grid min-w-6 place-items-center rounded-full px-1.5 py-0.5 text-2xs font-bold tabular-nums",
                              active
                                ? "bg-arena-on-primary/20 text-arena-on-primary"
                                : "bg-arena-bg text-arena-text-sec ring-1 ring-arena-border",
                            )}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </fieldset>

                  <fieldset
                    aria-label={t("view.label")}
                    className="inline-flex shrink-0 items-center self-end rounded-xl border border-arena-border bg-arena-surface p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      aria-pressed={viewMode === "list"}
                      aria-label={t("view.list")}
                      title={t("view.list")}
                      className={cn(
                        "press inline-flex size-11 items-center justify-center rounded-lg transition-colors",
                        viewMode === "list"
                          ? "bg-arena-surface-el text-arena-primary"
                          : "text-arena-text-muted hover:text-arena-text",
                      )}
                    >
                      <List size={16} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("cards")}
                      aria-pressed={viewMode === "cards"}
                      aria-label={t("view.cards")}
                      title={t("view.cards")}
                      className={cn(
                        "press inline-flex size-11 items-center justify-center rounded-lg transition-colors",
                        viewMode === "cards"
                          ? "bg-arena-surface-el text-arena-primary"
                          : "text-arena-text-muted hover:text-arena-text",
                      )}
                    >
                      <LayoutGrid
                        size={16}
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    </button>
                  </fieldset>
                </div>
              </div>

              <div className="min-w-0 lg:col-start-2">
                {visiblePlayers.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-arena-border bg-arena-surface py-12 text-center">
                    <Users2
                      size={24}
                      className="text-arena-text-muted"
                      strokeWidth={1.6}
                    />
                    <p className="text-sm font-semibold text-arena-text">
                      {t("search.noResults")}
                    </p>
                    {(search || positionFilter !== "all") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setPositionFilter("all");
                        }}
                        className="press inline-flex min-h-10 items-center rounded-full border border-arena-border bg-arena-surface-el px-4 text-xs font-bold text-arena-text hover:border-arena-primary"
                      >
                        {t("filters.clear")}
                      </button>
                    )}
                  </div>
                ) : viewMode === "list" ? (
                  <div className="space-y-5">
                    {sectorGroups.map(sector => (
                      <section key={sector.key} className="space-y-2">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-arena-text-muted">
                          {t(`sectors.${sector.key}`)} · {sector.players.length}
                        </h2>
                        <div className="space-y-2.5 xl:grid xl:grid-cols-2 xl:gap-3 xl:space-y-0">
                          {sector.players.map((player, index) => (
                            <SquadPlayerRow
                              key={player.id}
                              player={player}
                              index={index}
                              onEmail={openEmail}
                            />
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                ) : (
                  <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {visiblePlayers.map((player, index) => (
                      <ArenaPlayerCard
                        key={player.id}
                        player={player}
                        index={index}
                        teamName={activeTeam?.name}
                        teamLogo={activeTeam?.logoUrl}
                        teamColor={activeTeam?.kitColor}
                        teamAccentColor={activeTeam?.accentColor}
                        onEmail={openEmail}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}
