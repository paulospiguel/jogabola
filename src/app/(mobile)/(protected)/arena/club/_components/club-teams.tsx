"use client";

import { ArrowUpRight, CalendarDays, ChevronRight, Shield } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { TeamBadge } from "@/components/arena/team-badge";
import type { VisibleClubTeam } from "@/db/queries/club-calendar";
import { useTeams } from "@/hooks/use-teams";
import { useVisibleClubTeams } from "../_hooks/use-club-calendar";
import { clubErrorCode } from "../_utils/club-action-error";
import { useClub } from "./club-context";
import { ClubTeamActions } from "./club-team-actions";
import { ClubQueryProblem, ClubSkeletonRows } from "./club-ui";

function TeamRow({
  team,
  compact,
  owner,
  onEvents,
  pending,
}: {
  team: VisibleClubTeam;
  compact: boolean;
  owner: boolean;
  onEvents: () => void;
  pending: boolean;
}) {
  const t = useTranslations("clubWorkspace");
  const identity = (
    <>
      <TeamBadge teamId={team.id} logoUrl={team.logoUrl} name={team.name} />
      <div className="min-w-0 flex-1 wrap-anywhere">
        <p className="text-arena-body font-extrabold leading-tight">
          {team.name}
        </p>
        <p className="mt-1 text-arena-meta font-medium text-arena-text-sec">
          {team.access ? t(owner ? "manage" : "view") : t("noAccess")}
        </p>
      </div>
    </>
  );
  return (
    <li className="min-w-0">
      {team.access ? (
        <Link
          href={`/arena/team?teamId=${team.id}`}
          className="press group flex min-h-14 items-center gap-3 py-3 hover:text-arena-primary focus-visible:outline-arena-primary"
        >
          {identity}
          <ChevronRight
            className="shrink-0 text-arena-text-sec transition-transform motion-safe:group-hover:translate-x-1"
            size={18}
            aria-hidden
          />
        </Link>
      ) : (
        <div className="flex min-h-14 items-center gap-3 py-3">{identity}</div>
      )}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 pb-2">
          <ul className="flex flex-wrap gap-1">
            <li
              className={
                team.archived
                  ? "rounded-arena-badge border border-arena-border px-2 py-1 text-arena-meta font-bold text-arena-text-sec"
                  : "rounded-arena-badge bg-arena-primary/10 px-2 py-1 text-arena-meta font-bold text-arena-primary"
              }
            >
              {t(team.archived ? "archived" : "active")}
            </li>
            {team.tags.map(tag => (
              <li
                key={tag}
                className="rounded-arena-badge bg-arena-surface-el px-2 py-1 text-arena-meta font-semibold wrap-anywhere"
              >
                {tag}
              </li>
            ))}
          </ul>
          {team.access && !team.archived && (
            <button
              type="button"
              className="press inline-flex min-h-11 items-center gap-1.5 text-arena-meta font-bold text-arena-text-sec hover:text-arena-primary disabled:opacity-70"
              aria-label={t("teamEvents", { team: team.name })}
              onClick={onEvents}
              disabled={pending}
            >
              <CalendarDays size={16} aria-hidden />
              {t("events")}
              <ArrowUpRight size={15} aria-hidden />
            </button>
          )}
        </div>
      )}
    </li>
  );
}

export function VisibleTeams({ compact = false }: { compact?: boolean }) {
  const { club, accountId } = useClub();
  const t = useTranslations("clubWorkspace");
  const start = useTranslations("managementStart");
  const router = useRouter();
  const { selectTeamForNavigation, refetch } = useTeams();
  const query = useVisibleClubTeams(club.id);
  const [filter, setFilter] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const busy = useRef(false);
  async function events(id: number) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(false);
    try {
      if (await selectTeamForNavigation(id, accountId)) {
        router.push("/arena/events");
        return;
      }
    } catch {
      // Keep the club on screen and reconcile stale membership.
    }
    void query.refetch();
    void refetch();
    setError(true);
    setPending(false);
    busy.current = false;
  }
  if (query.error)
    return (
      <ClubQueryProblem
        retryLabel={t("retryTeams")}
        code={clubErrorCode(query.error)}
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    );
  if (!query.data) return <ClubSkeletonRows rows={2} />;
  if (!query.data.length)
    return (
      <ArenaEmptyState
        className="py-5"
        icon={Shield}
        title={t("none")}
        description={t("access")}
        action={
          <Link
            className="press inline-flex min-h-11 items-center gap-1 text-arena-body font-bold text-arena-primary"
            href={
              compact ? `/arena/club/${club.id}/teams` : "/arena/club?choose=1"
            }
          >
            {t(compact ? "allTeams" : "choose")}
            <ChevronRight size={15} aria-hidden />
          </Link>
        }
      />
    );
  const tags = [...new Set(query.data.flatMap(team => team.tags))];
  const selected = tags.includes(filter) ? filter : "";
  const shown = compact
    ? query.data.slice(0, 3)
    : query.data.filter(team => !selected || team.tags.includes(selected));
  return (
    <section className="jb-card min-w-0 px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-arena-section font-bold leading-tight text-arena-text">
          {selected
            ? t("filtered", { shown: shown.length, count: query.data.length })
            : t("visible", { count: query.data.length })}
        </h2>
        {compact && (
          <Link
            className="press inline-flex min-h-11 items-center gap-1 text-arena-meta font-bold text-arena-primary"
            href={`/arena/club/${club.id}/teams`}
          >
            {t("allTeams")}
            <ChevronRight size={15} aria-hidden />
          </Link>
        )}
      </div>
      {!compact && tags.length > 0 && (
        <fieldset
          aria-label={t("filter")}
          className="flex flex-wrap gap-1.5 py-3"
        >
          {["", ...tags].map(tag => (
            <button
              type="button"
              key={tag}
              aria-pressed={selected === tag}
              onClick={() => setFilter(tag)}
              className="press min-h-11 min-w-11 rounded-arena-control border border-arena-border px-3 text-arena-meta font-bold wrap-anywhere aria-pressed:border-arena-primary aria-pressed:bg-arena-primary/10 aria-pressed:text-arena-primary"
            >
              {tag || t("all")}
            </button>
          ))}
        </fieldset>
      )}
      {error && (
        <p role="alert" className="text-arena-body text-arena-danger">
          {start("switchError")}
        </p>
      )}
      <ul className="motion-lineup divide-y divide-arena-border">
        {shown.map(team => (
          <TeamRow
            key={team.id}
            team={team}
            compact={compact}
            owner={club.ownedTeams.some(item => item.id === team.id)}
            onEvents={() => void events(team.id)}
            pending={pending}
          />
        ))}
      </ul>
      {!compact && (
        <p className="border-t border-arena-border pt-3 text-arena-meta leading-relaxed text-arena-text-sec">
          {t(club.isOwner ? "scopeOwner" : "scope")}
        </p>
      )}
    </section>
  );
}

export function ClubTeams() {
  const { isAdmin, club } = useClub();
  const activeAdmin = isAdmin && !club.archivedAt;
  return (
    <div
      className={
        activeAdmin
          ? "grid items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(18rem,1fr)]"
          : "mx-auto max-w-3xl"
      }
    >
      <VisibleTeams />
      {activeAdmin && <ClubTeamActions />}
    </div>
  );
}
