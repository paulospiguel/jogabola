"use client";

import { ArrowRight, CalendarDays, Settings2, Trophy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { formatArenaDate } from "@/lib/arena-date";
import { useClubFixtures, useClubSeasons } from "../_hooks/use-club-calendar";
import { clubErrorCode } from "../_utils/club-action-error";
import {
  CLUB_CALENDAR_TIME_ZONE,
  zonedDateKey,
} from "../_utils/club-calendar-time";
import { partitionFixtures } from "../_utils/club-calendar-view";
import { useClub } from "./club-context";
import { ClubTeamActions } from "./club-team-actions";
import { VisibleTeams } from "./club-teams";
import { ClubQueryProblem, ClubSkeletonRows } from "./club-ui";
import { FixtureList } from "./fixture-list";

function NextGame() {
  const t = useTranslations("clubWorkspace");
  const labels = useTranslations("arenaClubCalendar");
  const locale = useLocale();
  const { club, isAdmin, canCreateFixtures } = useClub();
  const seasons = useClubSeasons(club.id);
  const fixtures = useClubFixtures(club.id);
  const [now] = useState(() => new Date());
  const base = `/arena/club/${club.id}`;
  const problem = seasons.error ? seasons : fixtures.error ? fixtures : null;
  if (problem)
    return (
      <ClubQueryProblem
        code={clubErrorCode(problem.error)}
        onRetry={() => void problem.refetch()}
        isRetrying={problem.isFetching}
      />
    );
  if (!seasons.data || !fixtures.data) return <ClubSkeletonRows rows={3} />;
  const day = zonedDateKey(now);
  const season = seasons.data.find(
    season =>
      season.startsOn &&
      season.startsOn <= day &&
      season.endsOn &&
      season.endsOn >= day,
  );
  const { upcoming } = partitionFixtures(fixtures.data, now);
  const [next, ...rest] = upcoming.filter(fixture => !fixture.cancelledAt);
  const seasonName =
    next?.season.name ??
    season?.name ??
    (seasons.data.length === 1 ? seasons.data[0].name : null);
  const setup = !seasons.data.length && isAdmin && !club.archivedAt;
  const create = canCreateFixtures && seasons.data.length > 0;
  return (
    <div className="min-w-0">
      <Link
        href={
          next
            ? `${base}/fixtures/${next.id}`
            : setup
              ? `${base}/settings`
              : create
                ? `${base}/fixtures/new`
                : `${base}/calendar`
        }
        className="press group relative isolate flex min-h-56 flex-col items-start justify-between gap-6 overflow-hidden rounded-arena-card bg-arena-night p-5 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arena-primary sm:min-h-64 sm:p-7"
      >
        <Image
          priority
          fill
          alt=""
          src="/images/website/field.webp"
          sizes="(min-width:1024px) 55vw, 100vw"
          className="absolute inset-0 -z-20 object-cover object-[62%_42%] transition-transform duration-700 motion-safe:group-hover:scale-105"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(115deg,rgba(8,18,14,.96)_5%,rgba(8,18,14,.68)_68%,rgba(8,18,14,.41))]"
        />
        <div className="flex w-full flex-wrap items-center justify-between gap-2 text-arena-meta font-bold">
          <span className="flex items-center gap-2 uppercase tracking-wider text-[#c6ff00]">
            <Trophy size={16} aria-hidden />
            {next ? labels("aside.nextFixture") : labels("nav.calendar")}
          </span>
          {seasonName && <span className="wrap-anywhere">{seasonName}</span>}
        </div>
        {next ? (
          <div className="space-y-2 wrap-anywhere">
            <p className="text-arena-meta font-bold">{next.competitionName}</p>
            <h2 className="font-display text-arena-heading font-bold leading-[1.03]">
              {next.team.name}
              <span className="block pt-1 text-arena-section font-medium">
                {labels("aside.vs")} {next.opponent.name}
              </span>
            </h2>
          </div>
        ) : (
          <div className="space-y-2">
            <h2 className="font-display text-arena-display font-bold leading-tight">
              {t(setup ? "firstSeason" : "noGame")}
            </h2>
            <p className="max-w-md text-arena-body leading-relaxed">
              {t(setup ? "seasonHint" : create ? "firstGame" : "gameScope")}
            </p>
          </div>
        )}
        <div className="flex w-full items-center gap-2 text-arena-body font-bold">
          <CalendarDays size={18} className="shrink-0" aria-hidden />
          {next ? (
            <time dateTime={next.startsAt}>
              {formatArenaDate(next.startsAt, locale, {
                timeZone: CLUB_CALENDAR_TIME_ZONE,
              })}
            </time>
          ) : setup ? (
            labels("nav.settings")
          ) : create ? (
            labels("calendar.newFixture")
          ) : (
            t("calendar")
          )}
          <ArrowRight className="ml-auto shrink-0 text-[#c6ff00]" aria-hidden />
        </div>
      </Link>
      <div className="flex items-center justify-between gap-3 py-2">
        <h2 className="text-arena-body font-extrabold">{t("competitive")}</h2>
        <Link
          href={`${base}/calendar`}
          className="press inline-flex min-h-11 items-center gap-1 text-arena-meta font-bold text-arena-primary"
        >
          {t("calendar")}
          <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
      {rest.length > 0 ? (
        <FixtureList fixtures={rest.slice(0, 2)} clubId={club.id} />
      ) : (
        <p className="text-arena-body leading-relaxed text-arena-text-sec">
          {t("difference")}
        </p>
      )}
    </div>
  );
}

export function ClubOverview() {
  const t = useTranslations("clubWorkspace");
  const labels = useTranslations("arenaClubCalendar.nav");
  const { club, isAdmin } = useClub();
  return (
    <>
      <ClubTeamActions afterCreation />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(19rem,1fr)] lg:gap-6">
        <NextGame />
        <div className="min-w-0 space-y-3">
          <VisibleTeams compact />
          <Link
            className="press jb-card flex items-center gap-3 px-4 py-4 hover:border-arena-primary"
            href={`/arena/club/${club.id}/settings`}
          >
            <Settings2
              className="shrink-0 text-arena-primary"
              aria-hidden
              size={19}
            />
            <div className="min-w-0 flex-1">
              <h2 className="text-arena-body font-bold">
                {t(isAdmin && !club.archivedAt ? "manageClub" : "details")}
              </h2>
              <p className="mt-1 text-arena-meta text-arena-text-sec">
                {labels("settings")}
              </p>
            </div>
            <ArrowRight size={17} aria-hidden />
          </Link>
        </div>
      </div>
    </>
  );
}
