"use client";

import { ArrowRight, CloudOff, Route } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import {
  availablePerspectives,
  buildTimeline,
  type JourneyData,
  type Perspective,
  shouldOfferFirstTeam,
  teamsFor,
} from "@/features/journey/model";
import { cn } from "@/lib/utils";
import { JourneyHistory } from "./journey-history";
import { JourneyLinks } from "./journey-links";

function Retry({ data }: { data: JourneyData }) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, start] = useTransition();
  const sources = (
    ["teams", "clubs", "confirmations", "career", "assessments"] as const
  )
    .filter(key => data[key] === null)
    .map(key => t(`personalJourney.sources.${key}`));
  return (
    <div
      role="alert"
      className="mt-4 flex flex-wrap items-center gap-x-3 rounded-arena-control border border-arena-border bg-arena-surface px-4 py-2 text-arena-body font-semibold"
    >
      <CloudOff size={19} className="text-arena-warning" aria-hidden />
      <p className="min-w-[10rem] flex-1">
        {t("personalJourney.partial", { sources: sources.join(", ") })}
      </p>
      <button
        className="press min-h-11 font-extrabold text-arena-primary disabled:opacity-70"
        type="button"
        disabled={pending}
        aria-busy={pending}
        onClick={() => start(() => router.refresh())}
      >
        {t("common.retry")}
      </button>
    </div>
  );
}

export function JourneyView({ data }: { data: JourneyData }) {
  const t = useTranslations("personalJourney");
  const [selection, setSelection] = useState<Perspective>("all");
  const options = availablePerspectives(data);
  const selected = options.includes(selection) ? selection : "all";
  const teams = teamsFor(data.teams, selected);
  const clubs =
    selected === "all" || selected === "clubs" ? (data.clubs ?? []) : [];
  const personal = selected === "all" || selected === "athlete";
  const assessment = personal ? data.assessments?.[0] : undefined;
  const years = buildTimeline(data.confirmations, data.career);
  const partial = Object.values(data).includes(null);
  const hasLinks = Boolean(teams.length || clubs.length || assessment);
  const hasHistory = personal && Boolean(data.career || years.length);
  const empty = !hasLinks && !years.length;
  const needsFirstTeam = selected === "all" && shouldOfferFirstTeam(data);
  return (
    <>
      {partial && <Retry data={data} />}
      {options.length > 2 && (
        <fieldset className="mt-3 flex min-w-0 flex-wrap gap-1.5 border-b border-arena-border pb-3 sm:gap-2">
          <legend className="sr-only">{t("perspectives")}</legend>
          {options.map(option => (
            <button
              type="button"
              key={option}
              onClick={() => setSelection(option)}
              aria-pressed={option === selected}
              className="press min-h-11 min-w-11 rounded-arena-control px-2.5 text-arena-meta font-bold text-arena-text-sec hover:bg-arena-surface-el aria-pressed:bg-arena-primary/10 aria-pressed:text-arena-primary aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-arena-primary sm:px-4 sm:text-arena-body"
            >
              {t(option)}
            </button>
          ))}
        </fieldset>
      )}
      {(empty || needsFirstTeam) && !partial ? (
        <ArenaEmptyState
          className="mt-6"
          icon={Route}
          title={empty ? t("emptyTitle") : t("noTeamTitle")}
          description={empty ? t("emptyBody") : t("noTeamBody")}
          action={
            <Link
              className="press inline-flex min-h-12 items-center justify-center gap-2 rounded-arena-control bg-arena-primary px-4 py-2 text-arena-body font-extrabold text-arena-on-primary"
              href="/arena"
            >
              {t("arena")} <ArrowRight size={17} aria-hidden />
            </Link>
          }
        />
      ) : null}
      <div
        key={selected}
        className={cn(
          "journey-content mt-5 grid min-w-0 grid-cols-1 items-start gap-6 lg:gap-10",
          hasLinks && hasHistory
            ? "lg:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)]"
            : "max-w-2xl",
        )}
      >
        {hasLinks && (
          <JourneyLinks teams={teams} clubs={clubs} assessment={assessment} />
        )}
        {hasHistory && (
          <JourneyHistory
            years={years}
            canEdit={data.career !== null}
            canCount={data.confirmations !== null}
          />
        )}
      </div>
    </>
  );
}
