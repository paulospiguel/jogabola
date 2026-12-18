"use client";

import { motion } from "framer-motion";
import {
  LayoutGrid,
  List,
  Pencil,
  Plus,
  ShieldCheck,
  Users2,
} from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { AddPlayerSheet } from "@/components/arena/add-player-sheet";
import { Cta } from "@/components/arena/cta";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { ArenaPlayerCard } from "@/components/arena/player-card";
import {
  ArenaQueryError,
  deriveQueryViewState,
} from "@/components/arena/query-state";
import { ArenaStatTile } from "@/components/arena/stat-tile";
import { JbIcon, type JbIconName } from "@/components/icons/jb/jb-icon";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { useTeams } from "@/hooks/use-teams";
import { cn } from "@/lib/utils";
import { useSquadClientState } from "../_hooks/use-squad-client-state";
import { SquadEmailSheet } from "./squad-email-sheet";
import { SquadGroupSheet } from "./squad-group-sheet";
import { SquadPlayerRow } from "./squad-player-row";
import { SquadSearchBar } from "./squad-search-bar";

type PositionFilter = "all" | "GK" | "DEF" | "MID" | "FWD";
type ViewMode = "cards" | "list";

const POSITION_FILTERS: readonly {
  key: PositionFilter;
  icon: JbIconName;
}[] = [
  { key: "all", icon: "squad" },
  { key: "GK", icon: "glove" },
  { key: "DEF", icon: "defend" },
  { key: "MID", icon: "pass" },
  { key: "FWD", icon: "shot" },
] as const;

function SquadCardsSkeleton() {
  return (
    <div
      className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-3"
      aria-hidden="true"
    >
      {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
        <div
          key={i}
          className="h-36 animate-pulse rounded-2xl bg-arena-surface-el"
        />
      ))}
    </div>
  );
}

export function SquadClient({ userId }: { userId: string }) {
  const t = useTranslations("arenaSquad");
  const format = useFormatter();
  const tNav = useTranslations("arenaNav");
  const tCommon = useTranslations("common");
  const { activeTeam } = useTeams();
  const [positionFilter, setPositionFilter] = useState<PositionFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("cards");

  const showStaffLink = Boolean(
    activeTeam && (activeTeam.isOwner || activeTeam.staffTitle !== null),
  );

  const {
    canManageRoster,
    activeTeamId,
    closeGroupSheet,
    editingGroupId,
    emailFeedback,
    emailLimit,
    emailMessage,
    emailPlayer,
    emailSubject,
    emailUsage,
    filter,
    filteredPlayers,
    filters,
    groupName,
    groupOpen,
    groups,
    groupSelection,
    isSendingEmail,
    openCreateGroup,
    openEditGroup,
    openEmail,
    players,
    saveGroup,
    search,
    sendEmailToPlayer,
    setEmailMessage,
    setEmailPlayer,
    setEmailSubject,
    setFilter,
    setGroupName,
    setSearch,
    setShowAdd,
    showAdd,
    squadState,
    toggleGroupPlayer,
  } = useSquadClientState();

  const visiblePlayers = useMemo(() => {
    if (positionFilter === "all") return filteredPlayers;
    return filteredPlayers.filter(p => p.position === positionFilter);
  }, [filteredPlayers, positionFilter]);

  const squadStats = useMemo(() => {
    const confirmed = players.filter(
      p => p.status === ATTENDANCE_STATUS.CONFIRMED,
    ).length;
    const reserves = players.filter(
      p => p.status === ATTENDANCE_STATUS.RESERVE,
    ).length;
    const rated = players.filter(p => (p.selfRating ?? p.rating) != null);
    const avgOvr =
      rated.length > 0
        ? rated.reduce((sum, p) => sum + (p.selfRating ?? p.rating ?? 0), 0) /
          rated.length
        : null;
    return { confirmed, reserves, avgOvr };
  }, [players]);

  const squadViewState = deriveQueryViewState({
    hasData: squadState.players.length > 0,
    isInitialLoading: squadState.isInitialLoading,
    isFetching: squadState.isFetching,
    error: squadState.error,
  });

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

      {groupOpen && (
        <SquadGroupSheet
          editing={Boolean(editingGroupId)}
          groupName={groupName}
          groupSelection={groupSelection}
          onClose={closeGroupSheet}
          onGroupNameChange={setGroupName}
          onSave={saveGroup}
          onTogglePlayer={toggleGroupPlayer}
          players={players}
          t={t}
        />
      )}

      <motion.div
        className="jb-page min-w-0 w-full max-w-full overflow-x-hidden"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className="jb-page-inner flex min-w-0 w-full max-w-full flex-col gap-5 pb-24">
          <header className="flex w-full min-w-0 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-arena-border/20 pb-2">
            <h1 className="jb-title min-w-0 break-words">{t("title")}</h1>

            <div className="flex flex-wrap items-center gap-2">
              {showStaffLink && (
                <Link
                  className="press inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-arena-border bg-arena-surface px-3 text-xs font-bold text-arena-text-sec transition-colors hover:border-arena-primary/35 hover:text-arena-text"
                  href="/arena/staff"
                >
                  <ShieldCheck size={14} strokeWidth={2} />
                  {tNav("staff")}
                </Link>
              )}
              {canManageRoster && (
                <Cta
                  variant="primary"
                  size="sm"
                  className="min-h-12 min-w-12 px-3"
                  aria-label={t("actions.addPlayer")}
                  onClick={() => setShowAdd(true)}
                >
                  <Plus size={18} strokeWidth={2.4} />
                  <span className="hidden sm:inline">
                    {t("actions.addPlayer")}
                  </span>
                </Cta>
              )}
            </div>
          </header>

          {/* ── 4-Tile Esports Squad Summary Strip ── */}
          <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
            <ArenaStatTile
              variant="esports"
              jbIcon="squad"
              tone="info"
              value={squadState.isInitialLoading ? "…" : players.length}
              label={t("stats.total")}
            />
            <ArenaStatTile
              variant="esports"
              jbIcon="callup"
              highlighted={players.length > 0}
              value={squadState.isInitialLoading ? "…" : squadStats.confirmed}
              label={t("stats.confirmed")}
            />
            <ArenaStatTile
              variant="esports"
              jbIcon="reserves"
              tone="warning"
              value={squadState.isInitialLoading ? "…" : squadStats.reserves}
              label={t("stats.reserves")}
            />
            <ArenaStatTile
              variant="esports"
              jbIcon="trophy"
              tone="highlight"
              value={
                squadStats.avgOvr == null
                  ? "—"
                  : format.number(Math.round(squadStats.avgOvr * 10))
              }
              label={t("stats.avgOvr")}
              sublabel={t("stats.avgOvrHint")}
            />
          </div>

          <section className="jb-esports-panel w-full min-w-0 max-w-full">
            {/* Status underline tabs */}
            <div
              role="tablist"
              aria-label={t("title")}
              className="grid grid-cols-2 items-center gap-1 border-b border-arena-border px-2 pt-2 min-[400px]:grid-cols-4"
            >
              {filters.map(({ key, label }) => {
                const active = filter === key;
                return (
                  <button
                    key={key}
                    id={`squad-tab-${key}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls="squad-roster-panel"
                    data-active={active}
                    onClick={() => setFilter(key)}
                    className={cn(
                      "jb-tab-underline press min-h-11 min-w-0 px-1 py-2 text-sm [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-arena-primary",
                      active
                        ? "text-arena-text"
                        : "text-arena-text-muted hover:text-arena-text-sec",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div
              id="squad-roster-panel"
              role="tabpanel"
              aria-labelledby={`squad-tab-${filter}`}
              className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 p-4 sm:p-6 lg:grid-cols-[200px_minmax(0,1fr)]"
            >
              <aside className="flex w-full min-w-0 max-w-full flex-col gap-4">
                <div className="flex w-full min-w-0 max-w-full gap-1.5 overflow-x-auto pb-1 scrollbar-none lg:flex-col lg:overflow-visible lg:pb-0">
                  {POSITION_FILTERS.map(({ key, icon }) => {
                    const active = positionFilter === key;
                    const label =
                      key === "all"
                        ? t("positions.all")
                        : tCommon.has(`positions.${key}`)
                          ? tCommon(`positions.${key}`)
                          : key;
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPositionFilter(key)}
                        className={cn(
                          "press flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-arena-primary",
                          active
                            ? "border-arena-primary/45 bg-arena-surface-el text-arena-text"
                            : "border-arena-border text-arena-text-sec hover:bg-arena-surface-el hover:text-arena-text",
                        )}
                      >
                        <JbIcon
                          name={icon}
                          size={16}
                          className={cn(
                            active
                              ? "text-arena-primary"
                              : "text-arena-text-muted",
                          )}
                        />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Roster groups quick section (accessible on mobile + desktop) */}
                <div className="min-w-0 border-t border-dashed border-arena-border/70 pt-3 lg:pt-4">
                  <div className="mb-2.5 flex min-w-0 items-center justify-between gap-2 px-1 lg:flex-col lg:items-stretch lg:gap-2 lg:px-0">
                    <span className="min-w-0 text-xs font-bold leading-tight text-arena-text-sec lg:px-1">
                      {t("groups.title")}
                    </span>
                    <button
                      type="button"
                      onClick={openCreateGroup}
                      className="press inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-[11px] font-bold text-arena-primary transition-colors hover:bg-arena-primary/10 sm:min-h-8 lg:w-full lg:justify-center lg:border lg:border-arena-primary/25 lg:bg-arena-primary/8 lg:px-3"
                    >
                      <Plus size={12} className="shrink-0" />
                      <span>{t("groups.new")}</span>
                    </button>
                  </div>
                  {groups.length > 0 && (
                    <div className="flex w-full min-w-0 max-w-full gap-2 overflow-x-auto pb-1 scrollbar-none lg:flex-col lg:space-y-1.5 lg:gap-0 lg:overflow-visible lg:pb-0">
                      {groups.map(group => (
                        <div
                          key={group.id}
                          className="flex min-h-11 max-w-[220px] shrink-0 items-center justify-between gap-2 rounded-xl border border-arena-border/70 bg-arena-bg/60 py-1 pr-1 pl-3 lg:max-w-none lg:shrink"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-bold text-arena-text">
                              {group.name}
                            </div>
                            <div className="truncate text-[10px] text-arena-text-muted">
                              {t("groups.count", {
                                count: group.playerIds.length,
                              })}
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label={t("groups.edit")}
                            onClick={() => openEditGroup(group)}
                            className="press flex size-11 shrink-0 items-center justify-center rounded-lg border border-arena-border bg-arena-surface text-arena-text-muted hover:text-arena-primary sm:size-8"
                          >
                            <Pencil size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </aside>

              {/* Right: Search + View Switcher + Cards Grid */}
              <div className="w-full min-w-0 max-w-full space-y-4">
                <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <SquadSearchBar
                      onSearchChange={setSearch}
                      placeholder={t("search.placeholder")}
                      search={search}
                    />
                  </div>

                  <div className="flex min-w-0 shrink-0 flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <span className="jb-kicker">
                      {t("stats.playerCount", { count: visiblePlayers.length })}
                    </span>

                    <fieldset
                      aria-label={t("view.label")}
                      className="inline-flex rounded-xl border border-arena-border bg-arena-bg/80 p-1"
                    >
                      <button
                        type="button"
                        onClick={() => setViewMode("cards")}
                        aria-pressed={viewMode === "cards"}
                        aria-label={t("view.cards")}
                        title={t("view.cards")}
                        className={cn(
                          "press inline-flex min-h-11 min-w-11 justify-center items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-bold transition-colors",
                          viewMode === "cards"
                            ? "bg-arena-primary text-arena-bg"
                            : "text-arena-text-muted hover:text-arena-text",
                        )}
                      >
                        <LayoutGrid
                          size={14}
                          strokeWidth={2.2}
                          aria-hidden="true"
                        />
                        <span className="hidden sm:inline">
                          {t("view.cards")}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("list")}
                        aria-pressed={viewMode === "list"}
                        aria-label={t("view.list")}
                        title={t("view.list")}
                        className={cn(
                          "press inline-flex min-h-11 min-w-11 justify-center items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-bold transition-colors",
                          viewMode === "list"
                            ? "bg-arena-primary text-arena-bg"
                            : "text-arena-text-muted hover:text-arena-text",
                        )}
                      >
                        <List size={14} strokeWidth={2.2} aria-hidden="true" />
                        <span className="hidden sm:inline">
                          {t("view.list")}
                        </span>
                      </button>
                    </fieldset>
                  </div>
                </div>

                {squadViewState.status === "loading" ? (
                  <SquadCardsSkeleton />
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
                          {t("actions.addPlayer")}
                        </Cta>
                      ) : undefined
                    }
                  />
                ) : visiblePlayers.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-arena-border/70 bg-arena-surface/40 py-14 text-center">
                    <div className="flex size-14 items-center justify-center rounded-2xl border border-arena-border bg-arena-surface">
                      <Users2
                        size={24}
                        className="text-arena-text-muted"
                        strokeWidth={1.5}
                      />
                    </div>
                    <p className="jb-font-esports text-[15px] font-bold text-arena-text">
                      {t("search.noResults")}
                    </p>
                    {canManageRoster && (
                      <Cta
                        variant="primary"
                        size="sm"
                        onClick={() => setShowAdd(true)}
                      >
                        {t("actions.addPlayer")}
                      </Cta>
                    )}
                  </div>
                ) : viewMode === "cards" ? (
                  <div className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-3">
                    {visiblePlayers.map((player, index) => (
                      <ArenaPlayerCard
                        key={player.id}
                        player={player}
                        index={index}
                        onEmail={openEmail}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {visiblePlayers.map((player, index) => (
                      <SquadPlayerRow
                        key={player.id}
                        player={player}
                        index={index}
                        onEmail={openEmail}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </motion.div>
    </>
  );
}
