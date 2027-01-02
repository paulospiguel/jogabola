import { ChevronRight, Shield, Target } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { ClubCrestIcon } from "@/components/arena/club-crest-icon";
import type {
  JourneyClub,
  JourneyData,
  JourneyTeam,
} from "@/features/journey/model";

interface Props {
  teams: JourneyTeam[];
  clubs: JourneyClub[];
  assessment?: NonNullable<JourneyData["assessments"]>[number];
}
const rowClass =
  "press flex min-h-16 items-center gap-3 rounded-arena-control px-1 py-3 hover:bg-arena-surface-el";
const iconClass =
  "size-10 shrink-0 rounded-arena-control bg-arena-surface-el p-2.5 text-arena-text-sec";
export function JourneyLinks({ teams, clubs, assessment }: Props) {
  const t = useTranslations("personalJourney");
  const staff = useTranslations("teamStaff");
  const position = useTranslations("arenaSelfAssessment");
  const format = useFormatter();
  return (
    <section className="min-w-0" aria-labelledby="journey-now">
      <h2 id="journey-now" className="mb-3 text-arena-section font-extrabold">
        {t("today")}
      </h2>
      <div className="rounded-arena-card border border-arena-border bg-arena-surface px-3 sm:px-4">
        <ul className="divide-y divide-arena-border">
          {teams.map(team => (
            <li key={team.id}>
              <Link
                className={rowClass}
                href={`/arena/team?teamId=${team.id}`}
                prefetch={false}
              >
                <Shield className={iconClass} aria-hidden />
                <span className="min-w-0 flex-1">
                  <strong className="block text-arena-body font-extrabold">
                    {team.name}
                  </strong>
                  <span className="mt-1 block text-arena-meta font-semibold text-arena-text-sec">
                    {[
                      team.owner && t("owner"),
                      team.staff &&
                        t("staffRole", {
                          title: staff(`titles.${team.staff}`),
                        }),
                      team.athlete && t("athlete"),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <ChevronRight
                  className="shrink-0 text-arena-text-sec"
                  size={18}
                  aria-hidden
                />
              </Link>
            </li>
          ))}
          {clubs.map(club => (
            <li key={`club-${club.id}`}>
              <Link
                className={rowClass}
                href={`/arena/club/${club.id}`}
                prefetch={false}
              >
                <ClubCrestIcon className={iconClass} />
                <span className="min-w-0 flex-1">
                  <strong className="block text-arena-body font-extrabold">
                    {club.name}
                  </strong>
                  <span className="mt-1 block text-arena-meta font-semibold text-arena-text-sec">
                    {club.owner ? t("clubOwner") : t(club.role)}
                  </span>
                </span>
                <ChevronRight
                  className="shrink-0 text-arena-text-sec"
                  size={18}
                  aria-hidden
                />
              </Link>
            </li>
          ))}
          {assessment && (
            <li>
              <Link className={rowClass} href="/arena/profile/self-assessment">
                <Target className={iconClass} aria-hidden />
                <span className="min-w-0 flex-1">
                  <strong className="block text-arena-body font-extrabold">
                    {position("card.title")}
                  </strong>
                  <span className="mt-1 block text-arena-meta font-semibold text-arena-text-sec">
                    {position(`positions.${assessment.primaryPosition}.label`)}
                  </span>
                </span>
                <span className="shrink-0 font-display text-arena-heading font-bold text-arena-primary">
                  {format.number(assessment.overall, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}
                  <span className="text-arena-body text-arena-text-sec">
                    {" "}
                    / 10
                  </span>
                </span>
                <ChevronRight
                  size={18}
                  className="shrink-0 text-arena-text-sec"
                  aria-hidden
                />
              </Link>
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}
