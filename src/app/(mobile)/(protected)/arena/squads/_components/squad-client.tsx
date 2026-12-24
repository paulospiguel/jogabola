"use client";
import {
  ArrowRight,
  Plus,
  SearchX,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AddPlayerSheet } from "@/components/arena/add-player-sheet";
import { PendingInvitations } from "@/components/arena/pending-invitations";
import {
  ArenaQueryError,
  deriveQueryViewState,
} from "@/components/arena/query-state";
import {
  SCREEN_HEADER_ACTION,
  SCREEN_HEADER_PRIMARY_ACTION,
  ScreenHeader,
} from "@/components/arena/screen-header";
import { LoadingStatus } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { type TeamSummary, useTeams } from "@/hooks/use-teams";
import { useSquadClientState } from "../_hooks/use-squad-client-state";
import { groupPlayersBySector, noFilters } from "../_utils/squad-sectors";
import { SquadControls, SquadFiltersSheet, SquadHero } from "./squad-controls";
import { SquadEmailSheet } from "./squad-email-sheet";
import { SquadPlayerRow } from "./squad-player-row";

function Loading() {
  return (
    <>
      <LoadingStatus />
      <Skeleton className="h-32 rounded-arena-card" />
      <Skeleton className="mt-4 h-12 rounded-arena-control" />
      {[1, 2, 3, 4, 5].map(n => (
        <Skeleton key={n} className="mt-4 h-14 rounded-arena-control" />
      ))}
    </>
  );
}

export function SquadClient({ userId }: { userId: string }) {
  const { activeTeam, activeTeamCan, teamsError, isLoading, myTeams, refetch } =
    useTeams();
  const home = useTranslations("arenaHome"),
    t = useTranslations("arenaSquad");
  return (
    <div className="squad-page">
      {teamsError ? (
        <ArenaQueryError
          title={home("teamsError")}
          description={t("empty.errorDescription")}
          retryLabel={t("actions.retry")}
          onRetry={() => void refetch()}
        />
      ) : activeTeam ? (
        <TeamRoster
          key={activeTeam.id}
          team={activeTeam}
          manage={activeTeamCan("roster.manage")}
          userId={userId}
        />
      ) : isLoading || myTeams.length ? (
        <Loading />
      ) : (
        <div className="squad-empty">
          <UsersRound />
          <h1>{home("noTeam")}</h1>
          <p>{home("teamIntro")}</p>
          <Link className="press sq-main" href="/arena">
            {home("nameTeam")}
            <ArrowRight />
          </Link>
        </div>
      )}
    </div>
  );
}

function TeamRoster({
  userId,
  team,
  manage,
}: {
  team: TeamSummary;
  userId: string;
  manage: boolean;
}) {
  const t = useTranslations("arenaSquad"),
    nav = useTranslations("arenaNav"),
    s = useTranslations("plantel"),
    common = useTranslations("common");
  const state = useSquadClientState(manage);
  const {
    squad,
    players,
    visible,
    filters,
    setFilters,
    clear,
    panel,
    setPanel,
    cards,
    setRecipient,
    emailPlayer,
  } = state;
  const view = deriveQueryViewState({ ...squad, hasData: !!players.length });
  const groups = groupPlayersBySector(visible);
  const add = () => setPanel("add");
  const close = () => setPanel(null);
  return (
    <>
      <ScreenHeader
        className="mb-3 md:mb-5"
        title={t("title")}
        actions={
          <>
            {(team.isOwner || team.staffTitle) && (
              <Link href="/arena/staff" className={SCREEN_HEADER_ACTION}>
                <ShieldCheck size={18} aria-hidden />
                {nav("staff")}
              </Link>
            )}
            {manage && view.status === "success" && (
              <button
                type="button"
                className={SCREEN_HEADER_PRIMARY_ACTION}
                onClick={add}
              >
                <Plus size={18} aria-hidden />
                {t("actions.add")}
              </button>
            )}
          </>
        }
      />
      {view.status === "loading" && <Loading />}
      {(view.status === "error" ||
        (view.status === "success" && view.hasBackgroundError)) && (
        <ArenaQueryError
          title={t("empty.errorTitle")}
          description={t("empty.errorDescription")}
          retryLabel={t("actions.retry")}
          onRetry={squad.refetch}
          isRetrying={squad.isFetching}
        />
      )}
      {view.status === "empty" && (
        <div className="squad-empty">
          <div className="sq-arrival">
            <strong>{team.name}</strong>
          </div>
          <UsersRound />
          <h2>{manage ? s("first") : t("empty.title")}</h2>
          <p>{manage ? s("firstHint") : s("emptyHint")}</p>
          {manage ? (
            <button type="button" className="press sq-main" onClick={add}>
              {s("add")}
              <Plus size={19} />
            </button>
          ) : (
            <Link href="/arena" className="press sq-main">
              {nav("arena")} <ArrowRight />
            </Link>
          )}
        </div>
      )}
      {manage && view.status === "empty" && (
        <PendingInvitations teamId={team.id} kind="roster" />
      )}
      {view.status === "success" && (
        <>
          {view.isRefreshing && <LoadingStatus label={common("updating")} />}
          <div className="squad-layout">
            <aside>
              <SquadHero
                players={players}
                pending={filters.verification === "pending"}
                toggle={() => {
                  clear();
                  if (filters.verification !== "pending")
                    setFilters({ ...noFilters, verification: "pending" });
                }}
              />
              <SquadControls state={state} />
              {manage && <PendingInvitations teamId={team.id} kind="roster" />}
            </aside>
            <div className="squad-results">
              <span aria-live="polite" className="sr-only">
                {t("summary.athletes", { count: visible.length })}
              </span>
              {(filters.verification !== "all" ||
                filters.position === "OTHER") && (
                <button
                  type="button"
                  className="press sq-selected"
                  onClick={clear}
                  aria-label={t("filters.clear")}
                >
                  {[
                    filters.position === "OTHER" && t("sectors.OTHER"),
                    filters.verification === "verified" &&
                      t("filters.verified"),
                    filters.verification === "pending" &&
                      t("status.pendingVerify"),
                    visible.length,
                  ]
                    .filter(v => v !== false)
                    .join(" · ")}
                  <X size={19} />
                </button>
              )}
              {!groups.length ? (
                <div className="squad-empty sq-miss">
                  <SearchX />
                  <h2>{s("noResults")}</h2>
                  <p>{s("try")}</p>
                  <button
                    type="button"
                    onClick={clear}
                    className="press sq-main"
                  >
                    {t("filters.clear")}
                    <X size={18} />
                  </button>
                </div>
              ) : (
                groups.map(({ key, players }) => (
                  <section key={key}>
                    <div className="sq-sector">
                      <h2>{t(`sectors.${key}`)}</h2>
                      <span>
                        {t("summary.athletes", { count: players.length })}
                      </span>
                    </div>
                    <ul
                      key={cards ? "cards" : "list"}
                      className={cards ? "sq-grid" : "sq-list"}
                    >
                      {players.map((player, i) => (
                        <SquadPlayerRow
                          player={player}
                          key={player.id}
                          index={i}
                          cards={cards}
                          self={player.id === userId}
                          onEmail={manage ? setRecipient : undefined}
                        />
                      ))}
                    </ul>
                  </section>
                ))
              )}
            </div>
          </div>
        </>
      )}
      {panel === "add" && manage && (
        <AddPlayerSheet teamId={team.id} onClose={close} onAdded={clear} />
      )}
      {panel === "filters" && (
        <SquadFiltersSheet state={state} manage={manage} close={close} />
      )}
      {emailPlayer && (
        <SquadEmailSheet
          player={emailPlayer}
          team={team}
          onClose={() => setRecipient(null)}
        />
      )}
    </>
  );
}
