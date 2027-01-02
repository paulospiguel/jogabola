"use client";
import {
  ChevronRight,
  Clock3,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { AthleteProfile } from "@/actions/teams.actions";
import { JbAvatar } from "@/components/arena/avatar";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import { OwnerBadge } from "@/components/arena/owner-badge";
import {
  SCREEN_HEADER_ICON_ACTION,
  ScreenHeader,
} from "@/components/arena/screen-header";
import type { TeamSummary } from "@/hooks/use-teams";
import { canDo, canRemoveFromRoster, getStaffAction } from "@/lib/staff-ui";
import { SquadEmailSheet } from "../../../_components/squad-email-sheet";
import { normalizePlayerSector } from "../../../_utils/squad-sectors";
import { AthleteHistoryRow } from "./athlete-history-row";
import { PresenceCard } from "./presence-card";
import { RemoveFromRosterDialog } from "./remove-from-roster-dialog";
import { StaffAction } from "./staff-action";

const AthleteCredential = dynamic(() =>
  import("./athlete-credential").then(m => m.AthleteCredential),
);

interface HistoryEntry {
  id: number;
  title: string;
  startsAt: string | Date;
  status: string;
}
export interface AthleteProfileViewProps {
  athlete: AthleteProfile;
  team: TeamSummary;
  history: HistoryEntry[];
  isSelf: boolean;
  onRemoved: () => void;
}
export function AthleteProfileView({
  athlete: a,
  team,
  history,
  isSelf,
  onRemoved,
}: AthleteProfileViewProps) {
  const t = useTranslations("arenaAthleteProfile"),
    s = useTranslations("plantel"),
    r = useTranslations("arenaSquad"),
    all = useTranslations();
  const [expanded, setExpanded] = useState(false),
    [full, setFull] = useState(false),
    [email, setEmail] = useState(false),
    [more, setMore] = useState(false);
  const staffAction = getStaffAction(team.isOwner, {
    ...a,
    staffTitle: a.staffTitle ?? null,
  });
  const showRemove = canRemoveFromRoster(team, {
    ...a,
    staffTitle: a.staffTitle ?? null,
  });
  const contact = !!a.email && canDo(team, "roster.manage");
  const pos = normalizePlayerSector(a.position);
  const position = pos === "OTHER" ? r("sectors.OTHER") : r(`positions.${pos}`);
  const Mark = a.isVerified ? ShieldCheck : Clock3;
  const skills = a.skills;
  const keys = [
    "defense",
    "passing",
    ...(skills?.goalkeeping != null
      ? ["goalkeeping" as const]
      : ["technique" as const]),
    "finishing",
    "pace",
    "physical",
    ...(skills?.goalkeeping != null ? ["technique" as const] : []),
  ] as const;
  useEffect(() => {
    if (window.location.hash === "#history") {
      setFull(true);
      document.getElementById("history")?.scrollIntoView();
    }
  }, []);
  return (
    <div className="squad-page sq-profile">
      <ScreenHeader
        className="mb-3 md:mb-5"
        title={s("profile")}
        back={{ href: "/arena/squads", label: t("actions.back") }}
        actions={
          contact &&
          a.isVerified && (
            <button
              type="button"
              className={SCREEN_HEADER_ICON_ACTION}
              aria-label={r("email.open")}
              onClick={() => setEmail(true)}
            >
              <Mail size={20} aria-hidden />
            </button>
          )
        }
      />
      <div className="sq-profile-grid">
        <div>
          <section className="sq-cover">
            <span aria-hidden className="sq-face">
              <JbAvatar size={190} image={a.image} name={a.name} />
            </span>
            <strong>{team.name}</strong>
            <h2>{a.name}</h2>
            <p>
              {a.nationality && <NationalityFlag nationality={a.nationality} />}
              {a.shirtNumber != null && <span>#{a.shirtNumber} ·</span>}{" "}
              {position}
            </p>
            <p className={a.isVerified ? undefined : "sq-waiting"}>
              <Mark size={18} />
              {a.isVerified ? s("verified") : r("status.pendingVerify")}
            </p>
            {(a.isTeamOwner || a.staffTitle) && (
              <p>
                {a.isTeamOwner ? (
                  <OwnerBadge label={all("teamStaff.owner")} />
                ) : (
                  all(`teamStaff.titles.${a.staffTitle}`)
                )}
              </p>
            )}
          </section>
          <div className="sq-attributes">
            <h2>
              {s("rating")}
              {a.selfRating != null && (
                <b>{Math.round(a.selfRating * 10)} / 100</b>
              )}
            </h2>
            {!a.isVerified && <p>{s("pending")}</p>}
            {skills ? (
              <>
                <button
                  className="press sq-expand"
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setExpanded(!expanded)}
                >
                  {s("traits", {
                    count: expanded ? keys.length : 3,
                    total: keys.length,
                  })}
                  <ChevronRight size={18} />
                </button>
                {keys.slice(0, expanded ? keys.length : 3).map(k => (
                  <div key={k} className="sq-attribute">
                    <span>{all(`arenaSelfAssessment.skills.${k}.label`)}</span>
                    <span>
                      <i style={{ width: `${(skills[k] ?? 0) * 10}%` }} />
                    </span>
                    <b>{skills[k]}/10</b>
                  </div>
                ))}
              </>
            ) : (
              <p>{s("noRating")}</p>
            )}
            {isSelf && (
              <Link
                className="press sq-link"
                href="/arena/profile/self-assessment"
              >
                <Sparkles size={18} />
                {t("attributes.cta")}
              </Link>
            )}
          </div>
        </div>
        <div>
          <section id="history">
            <h2>
              {history.length ? (
                <button
                  className="press sq-expand"
                  type="button"
                  aria-expanded={full}
                  onClick={() => setFull(!full)}
                >
                  {s("history")}
                  <ChevronRight size={20} />
                </button>
              ) : (
                s("history")
              )}
            </h2>
            {history.length ? (
              history
                .slice(0, full ? history.length : 1)
                .map((item, i) => (
                  <AthleteHistoryRow key={item.id} index={i} item={item} />
                ))
            ) : (
              <p>{s("emptyHistory")}</p>
            )}
            {full && !!history.length && <PresenceCard history={history} />}
          </section>
          {contact && !a.isVerified && (
            <button
              type="button"
              className="press sq-main w-full my-4"
              onClick={() => setEmail(true)}
            >
              {r("email.open")}
              <Mail size={18} />
            </button>
          )}
          {staffAction && (
            <StaffAction
              action={staffAction}
              teamId={team.id}
              userId={a.id}
              name={a.name}
              inClub={team.clubId != null}
            />
          )}
          {showRemove && (
            <RemoveFromRosterDialog
              team={team}
              athlete={a}
              onRemoved={onRemoved}
            />
          )}
          {a.isRegistered && (
            <>
              <button
                type="button"
                className="press sq-expand sq-more"
                aria-expanded={more}
                onClick={() => setMore(!more)}
              >
                {s("credential")}
                <ChevronRight size={18} />
              </button>
              {more && (
                <AthleteCredential
                  athlete={a}
                  team={team}
                  positionLabel={position}
                />
              )}
            </>
          )}
        </div>
      </div>
      {contact && email && (
        <SquadEmailSheet
          player={a}
          team={team}
          onClose={() => setEmail(false)}
        />
      )}
    </div>
  );
}
