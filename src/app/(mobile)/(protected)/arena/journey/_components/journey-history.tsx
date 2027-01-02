import {
  ArrowUpRight,
  CalendarCheck,
  ChevronDown,
  PencilLine,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { JourneyYear } from "@/features/journey/model";

function RecordDetail({
  record,
}: {
  record: NonNullable<JourneyYear["record"]>;
}) {
  const t = useTranslations("personalJourney");
  const { games, training, challenges, total } = record;
  const counts = {
    games,
    training,
    challenges,
    other: total - games - training - challenges,
  };
  return (
    <details className="group">
      <summary className="press flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-arena-control py-1 marker:hidden [&::-webkit-details-marker]:hidden">
        <CalendarCheck
          size={19}
          className="shrink-0 text-arena-primary"
          aria-hidden
        />
        <span className="min-w-0 flex-1">
          <strong className="block text-arena-body font-extrabold">
            {t("confirmed", { count: total })}
          </strong>
          <span className="mt-0.5 block text-arena-meta font-semibold text-arena-text-sec">
            {t("recorded")}
          </span>
        </span>
        <ChevronDown
          size={18}
          aria-hidden
          className="shrink-0 text-arena-text-sec motion-safe:transition-transform group-open:rotate-180"
        />
      </summary>
      <dl className="mt-2 mb-1 ml-8 space-y-1.5 border-l-2 border-arena-primary/40 pl-3 text-arena-meta text-arena-text-sec">
        {(["games", "training", "challenges", "other"] as const).map(
          type =>
            counts[type] > 0 && (
              <div
                className="flex items-center justify-between gap-2"
                key={type}
              >
                <dt>{t(type)}</dt>
                <dd className="font-bold tabular-nums text-arena-text">
                  {counts[type]}
                </dd>
              </div>
            ),
        )}
      </dl>
    </details>
  );
}

export function JourneyHistory({
  years,
  canEdit,
  canCount,
}: {
  years: JourneyYear[];
  canEdit: boolean;
  canCount: boolean;
}) {
  const t = useTranslations("personalJourney");
  const profile = useTranslations("playerProfile.history");
  const [picked, setPicked] = useState("");
  const filter = years.some(entry => String(entry.year) === picked)
    ? picked
    : "";
  const visible = filter
    ? years.filter(entry => String(entry.year) === filter)
    : years;
  return (
    <section className="min-w-0" aria-labelledby="journey-history">
      <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="journey-history" className="text-arena-section font-extrabold">
          {t("history")}
        </h2>
        {years.length > 1 && (
          <select
            className="press min-h-11 max-w-full cursor-pointer rounded-arena-control border border-arena-control bg-arena-surface px-2 text-arena-body font-bold text-arena-text"
            aria-label={t("yearFilter")}
            value={filter}
            onChange={event => setPicked(event.target.value)}
          >
            <option value="">{t("allYears")}</option>
            {years.map(entry => (
              <option key={entry.year} value={entry.year}>
                {entry.year}
              </option>
            ))}
          </select>
        )}
      </div>
      {years.length > 0 ? (
        <ol
          className="relative ml-2 border-l border-arena-border pl-5"
          key={filter}
        >
          {visible.map(({ year, record, career }) => (
            <li key={year} className="relative pb-5 last:pb-2">
              <span
                className="absolute -left-[27px] top-2 size-3 rounded-full border-[3px] border-arena-primary bg-arena-bg ring-4 ring-arena-bg"
                aria-hidden
              />
              <h3 className="mb-2 font-display text-arena-heading leading-7 font-bold tabular-nums">
                {year}
              </h3>
              <div className="space-y-3">
                {record && <RecordDetail record={record} />}
                {career.map(spell => (
                  <div
                    className="flex items-center gap-3"
                    key={JSON.stringify([spell.teamName, spell.endYear])}
                  >
                    <PencilLine
                      size={19}
                      className="shrink-0 text-arena-text-sec"
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <strong className="block text-arena-body font-extrabold">
                        {spell.teamName}
                      </strong>
                      <span className="mt-0.5 block text-arena-meta font-semibold text-arena-text-sec">
                        {spell.startYear}
                        {spell.startYear !== spell.endYear &&
                          ` – ${spell.endYear ?? profile("present")}`}{" "}
                        · {t("declared")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        canEdit &&
        canCount && (
          <p className="text-arena-body text-arena-text-sec">
            {t("noHistory")}
          </p>
        )
      )}
      {years.some(entry => entry.record) && (
        <p className="mt-2 text-arena-meta leading-5 text-arena-text-sec">
          {t("attendanceNote")}
        </p>
      )}
      {canEdit && (
        <div className="mt-4 border-t border-arena-border pt-1.5">
          <Link
            href="/arena/profile/public?panel=history"
            prefetch={false}
            className="press inline-flex min-h-11 items-center gap-2 text-arena-body font-bold text-arena-primary"
          >
            {t("edit")}
            <ArrowUpRight size={17} className="shrink-0" aria-hidden />
          </Link>
          <p className="text-arena-meta leading-5 text-arena-text-sec">
            {t("visibility")}
          </p>
        </div>
      )}
    </section>
  );
}
