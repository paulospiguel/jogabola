"use client";

import { Archive, ArrowRight, ChevronRight, Shield, Users } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { ArenaQueryError } from "@/components/arena/query-state";
import { useTeamGate } from "@/components/arena/team-gate-context";
import { useTeams } from "@/hooks/use-teams";
import {
  canStartTeamDirectly,
  type ManagementIntent,
  managementOptions,
} from "@/lib/onboarding-continuation";
import { CreateClubSheet } from "../club/_components/create-club-sheet";
import { useMyClubs } from "../club/_hooks/use-club-calendar";
import { ArenaDashboard } from "./arena-dashboard";
import { ArenaPhoto } from "./dashboard-matchday-hero";
import { DashboardSkeleton } from "./dashboard-skeleton";
import "./arena-home.css";

type Team = { id: number; name: string };
type Dialog = { team: Team; created: boolean };

// A switch revalidates the layout. Request the clean destination with the
// new server session without racing the pending router refresh.
function exit() {
  window.location.replace("/arena");
}

export function ManagementStart({
  accountId,
  intent,
  archivedTeams,
}: {
  accountId: string;
  intent: ManagementIntent;
  archivedTeams: readonly Team[];
}) {
  const t = useTranslations("managementStart");
  const entry = useTranslations("entry");
  const teams = useTeams();
  const club = intent === "club";
  const clubs = useMyClubs(club, true);
  const { openTeamCreation, onTeamCreated } = useTeamGate();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [switching, setSwitching] = useState(false);
  const [failed, setFailed] = useState(false);
  const lock = useRef(false);
  const options = managementOptions(intent, teams.myTeams);
  const memberships = club ? (clubs.data ?? []) : [];
  const available = memberships.filter(item => item.archivedAt === null);
  const archives = [
    ...archivedTeams.map(team => ({
      name: team.name,
      label: "teamArchive" as const,
      href: `/arena/team?teamId=${team.id}`,
    })),
    ...memberships
      .filter(item => item.archivedAt !== null && item.isOwner)
      .map(item => ({
        name: item.name,
        label: "clubArchive" as const,
        href: `/arena/club/${item.id}/settings`,
      })),
  ];
  const destinations = available.filter(item => item.role === "admin");
  const hasChoices = !!(options.length || available.length || archives.length);
  const busy = teams.isLoading || (club && clubs.isLoading);
  const error = teams.teamsError || (club && clubs.isError);
  const empty = teams.myTeams.length === 0;
  useEffect(
    () =>
      onTeamCreated(team => {
        if (club) setDialog({ team, created: true });
        else exit();
      }),
    [club, onTeamCreated],
  );

  // Preserve the usual first call-up, without adding a setup step for a single active team.
  if (
    !dialog &&
    !busy &&
    !error &&
    !club &&
    !archives.length &&
    canStartTeamDirectly(teams.myTeams)
  ) {
    return <ArenaDashboard userId={accountId} />;
  }
  async function choose(team: Team) {
    if (lock.current) return;
    if (club) {
      setDialog({ team, created: false });
      return;
    }
    lock.current = true;
    setSwitching(true);
    setFailed(false);
    try {
      if (await teams.selectTeamForNavigation(team.id, accountId)) {
        exit();
        return;
      }
    } catch {
      // Keep the current team and let the user reload their permissions.
    }
    lock.current = false;
    setSwitching(false);
    setFailed(true);
  }
  const first = empty && !hasChoices;
  const heading = club ? (first ? "clubStart" : "clubChoice") : "teamChoice";
  const detail =
    archives.length && !options.length && !available.length
      ? "archived"
      : club
        ? available.length && !options.length
          ? "existing"
          : first
            ? "intro"
            : options.length
              ? "eligible"
              : "requiresOwner"
        : "organise";
  const retry = () => {
    void teams.refetch();
    void teams.refetchPlan();
    if (club) void clubs.refetch();
  };
  return (
    <>
      {dialog && (
        <CreateClubSheet
          teamId={dialog.team.id}
          teamName={dialog.team.name}
          setup={{
            accountId,
            destinations,
          }}
          onClose={dialog.created ? exit : () => setDialog(null)}
        />
      )}
      {busy ? (
        <DashboardSkeleton />
      ) : (
        <div className="pitch-home pitch-welcome">
          <ArenaPhoto image="tunel">
            <div className="pitch-copy">
              <p className="pitch-kicker">{entry(intent)}</p>
              <h1>{t(error ? "resume" : heading)}</h1>
            </div>
          </ArenaPhoto>
          <div className="pitch-guide min-w-0">
            {error ? (
              <ArenaQueryError
                title={t("loadError")}
                retryLabel={entry("retry")}
                onRetry={retry}
              />
            ) : (
              <>
                <p>{t(detail)}</p>
                {club &&
                  available.map(item => (
                    <Link
                      className="press pitch-resource"
                      key={item.id}
                      href={`/arena/club/${item.id}`}
                      replace
                    >
                      <Shield size={22} aria-hidden />
                      <span className="min-w-0 flex-1">
                        {item.name}
                        <small>
                          {item.ownedTeams.length
                            ? t("openWith", {
                                teams: item.ownedTeams
                                  .map(team => team.name)
                                  .join(" · "),
                              })
                            : t("open")}
                        </small>
                      </span>
                      <ChevronRight size={20} aria-hidden />
                    </Link>
                  ))}
                {options.map(team => (
                  <button
                    type="button"
                    className="press pitch-resource w-full text-left disabled:opacity-60"
                    key={team.id}
                    disabled={switching}
                    onClick={() => choose(team)}
                  >
                    <Users size={22} aria-hidden />
                    <span className="min-w-0 flex-1">
                      {team.name}
                      <small>
                        {t(
                          club
                            ? destinations.length
                              ? "linkOrCreate"
                              : "createWith"
                            : "select",
                        )}
                      </small>
                    </span>
                    <ChevronRight size={20} aria-hidden />
                  </button>
                ))}
                {archives.map(item => (
                  <Link
                    className="press pitch-resource"
                    key={item.href}
                    href={item.href}
                  >
                    <Archive size={22} aria-hidden />
                    <span className="min-w-0 flex-1">
                      {item.name}
                      <small>{t(item.label)}</small>
                    </span>
                    <ChevronRight size={20} aria-hidden />
                  </Link>
                ))}
                {failed && (
                  <ArenaQueryError
                    title={t("switchError")}
                    retryLabel={entry("refresh")}
                    onRetry={() => window.location.reload()}
                  />
                )}
                {teams.planError ? (
                  <ArenaQueryError
                    title={t("loadError")}
                    retryLabel={entry("retry")}
                    onRetry={retry}
                  />
                ) : (
                  !teams.isPlanLoading &&
                  (teams.canCreateTeam ? (
                    <button
                      type="button"
                      className={
                        hasChoices
                          ? "press mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-arena-card border border-arena-border bg-arena-surface px-3 py-2 font-bold text-arena-primary"
                          : "press pitch-cta"
                      }
                      disabled={switching}
                      onClick={openTeamCreation}
                    >
                      {t(first ? "first" : "create")}
                      <ArrowRight size={20} aria-hidden />
                    </button>
                  ) : (
                    <Link className="press pitch-resource" href="/pricing">
                      <span>
                        {t("limit")}
                        <small>{t("limits")}</small>
                      </span>
                      <ChevronRight size={20} aria-hidden />
                    </Link>
                  ))
                )}
              </>
            )}
            <button
              type="button"
              className="press pitch-create"
              disabled={switching}
              onClick={exit}
            >
              {t("later")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
