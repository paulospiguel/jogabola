import { ArrowRight, ChevronRight, ScanLine, Sparkles } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ClubCrestIcon } from "@/components/arena/club-crest-icon";
import { PendingTransferCards } from "@/components/arena/pending-transfer-card";
import { FEATURES } from "@/lib/features";
import { useMyClubs } from "../club/_hooks/use-club-calendar";
import { ArenaPhoto } from "./dashboard-matchday-hero";

export function FirstVisit({
  athlete,
  create,
  personal,
}: {
  athlete: boolean;
  personal?: ReactNode;
  create: () => void;
}) {
  const t = useTranslations("arenaHome");
  const dash = useTranslations("arenaDashboard");
  const nav = useTranslations("arenaNav");
  const clubs = useMyClubs(FEATURES.clubCalendar, true);
  const calendar = useTranslations("arenaClubCalendar");
  return (
    <div className="pitch-home pitch-welcome">
      <ArenaPhoto image={athlete ? "kick" : "tunel"}>
        <div className="pitch-copy">
          <p className="pitch-kicker">{nav("arena")}</p>
          <h1>{t(athlete ? "playerTitle" : "noTeam")}</h1>
        </div>
      </ArenaPhoto>
      <div className="pitch-guide">
        {personal}
        <PendingTransferCards className="mb-4" />
        {FEATURES.clubCalendar && !clubs.error && !!clubs.data?.length && (
          <Link
            className="press pitch-resource mb-4 min-h-11"
            href="/arena/club?choose=1"
          >
            <ClubCrestIcon className="size-5" />
            <span>{calendar("entry.myClubsLabel")}</span>
            <ChevronRight size={18} aria-hidden />
          </Link>
        )}
        <p>{t(athlete ? "invitation" : "teamIntro")}</p>
        {athlete ? (
          <>
            <Link className="press pitch-cta" href="/arena/profile/public">
              {t("playerLink")}
              <ArrowRight size={20} aria-hidden />
            </Link>
            <p className="pitch-privacy">{t("privacy")}</p>
            <button
              className="press pitch-create"
              type="button"
              onClick={create}
            >
              {dash("noTeam.cta")}
            </button>
            <h2>{dash("tabs.discover")}</h2>
            <Link
              className="press pitch-resource"
              href="/arena/profile/self-assessment"
            >
              <Sparkles size={20} aria-hidden />
              <span>
                {t("assessment")}
                <small>{t("assessHint")}</small>
              </span>
              <ChevronRight size={18} aria-hidden />
            </Link>
            <Link className="press pitch-resource" href="/arena/simulator">
              <ScanLine size={20} aria-hidden />
              <span>
                {nav("simulator")}
                <small>{t("simulate")}</small>
              </span>
              <ChevronRight size={18} aria-hidden />
            </Link>
          </>
        ) : (
          <>
            <button className="press pitch-cta" type="button" onClick={create}>
              {dash("noTeam.cta")}
              <ArrowRight size={20} aria-hidden />
            </button>
            <h2>{t("first")}</h2>
            <ol>
              {(["name", "schedule", "share"] as const).map((key, i) => (
                <li key={key}>
                  <b aria-hidden>{i + 1}</b>
                  <span>
                    {key === "name" ? t("nameTeam") : t(key)}
                    <small>{t(`${key}Hint`)}</small>
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
export function EmptyCalendar({
  canCreate,
  resume,
  name,
  first,
  create,
}: {
  canCreate: boolean;
  resume: boolean;
  name: string;
  first: boolean;
  create: () => void;
}) {
  const t = useTranslations("arenaHome");
  const dash = useTranslations("arenaDashboard.cockpit");
  const c = useTranslations("callups");
  return (
    <ArenaPhoto image="kick">
      <div className="pitch-copy">
        <p className="pitch-kicker">{canCreate ? t("noEvents") : name}</p>
        <h1>
          {canCreate
            ? resume
              ? c("resume")
              : t(first ? "firstMatch" : "nextMatch")
            : c("noUpcoming")}
        </h1>
        {canCreate ? (
          <button className="press pitch-cta" type="button" onClick={create}>
            {resume ? c("resumeShort") : c("create")}
            <ArrowRight size={20} aria-hidden />
          </button>
        ) : (
          <Link href="/arena/squads" className="press pitch-cta">
            {dash("viewSquad")}
            <ArrowRight size={20} aria-hidden />
          </Link>
        )}
      </div>
    </ArenaPhoto>
  );
}
