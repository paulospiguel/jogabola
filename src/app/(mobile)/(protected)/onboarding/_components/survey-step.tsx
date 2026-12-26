import {
  CalendarDays,
  ChartNoAxesColumn,
  ChevronDown,
  CircleHelp,
  Mail,
  MessagesSquare,
  RefreshCw,
  Shirt,
  Trophy,
  UserRoundPlus,
  UsersRound,
  Wallet,
} from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ClubCrestIcon } from "@/components/arena/club-crest-icon";
import { FEATURES } from "@/lib/features";
import {
  goals,
  type SurveyDraft,
  situations,
  type UserRole,
} from "@/lib/onboarding";
import { offeredOrientations } from "@/lib/onboarding-continuation";
import { ChoiceMark } from "./choice-sheet";
import { toggleSurveyChoice } from "./survey-choices";
import { SurveySelect } from "./survey-select";

const symbols = {
  organize_games: CalendarDays,
  payments: Wallet,
  grow_team: UserRoundPlus,
  stats: ChartNoAxesColumn,
  communication: MessagesSquare,
  competitions: Trophy,
  team: UsersRound,
  club: ClubCrestIcon,
  undecided: CircleHelp,
  casual: Shirt,
  league: Trophy,
  migrated: RefreshCw,
};

export function RoleCards({
  selected,
  choose,
}: {
  selected: UserRole | null;
  choose: (value: UserRole) => void;
}) {
  const t = useTranslations("entry");
  return (
    <div className="journey-roles">
      {(["captain", "athlete"] as const).map(role => (
        <button
          key={role}
          type="button"
          className="press journey-card"
          aria-pressed={selected === role}
          onClick={() => choose(role)}
        >
          <Image
            src={
              role === "captain"
                ? "/images/website/capitao.webp"
                : "/images/website/kick.webp"
            }
            sizes="(max-width: 640px) 100vw, 660px"
            alt=""
            priority
            fill
          />
          <strong>
            {t(
              role === "captain"
                ? FEATURES.clubCalendar
                  ? "manageRole"
                  : "team"
                : "playRole",
            )}
          </strong>
          <span>{t(`${role}Detail`)}</span>
          <ChoiceMark checked={selected === role} />
        </button>
      ))}
    </div>
  );
}

interface SurveyProps {
  role: UserRole;
  draft: SurveyDraft;
  update: (changes: Partial<SurveyDraft>) => void;
  context: boolean;
}

export function SurveyStep({ role, draft, update, context }: SurveyProps) {
  const t = useTranslations("entry");
  const count = draft.intentions.length;
  const athlete = role === "athlete";
  const [expanded, setExpanded] = useState(
    !!(draft.nationality || (!athlete && draft.context)),
  );
  if (!context)
    return (
      <div className="journey-options" data-goals={role}>
        {goals[role].map(goal => {
          const Icon = symbols[goal];
          const checked = draft.intentions.includes(goal);
          return (
            <button
              type="button"
              key={goal}
              className="press journey-option"
              aria-pressed={checked}
              aria-disabled={!checked && count === 3}
              onClick={() =>
                update({
                  intentions: toggleSurveyChoice(draft.intentions, goal),
                })
              }
            >
              <Icon size={22} aria-hidden />
              <span>{t(goal)}</span>
              <ChoiceMark checked={checked} />
            </button>
          );
        })}
      </div>
    );
  const intent = draft.managementIntent;
  return (
    <>
      <div className="journey-options">
        {athlete
          ? situations.athlete.map(item => {
              const Icon = symbols[item];
              const checked = draft.context === item;
              return (
                <button
                  type="button"
                  className="press journey-option"
                  key={item}
                  aria-pressed={checked}
                  onClick={() => update({ context: checked ? "" : item })}
                >
                  <Icon size={22} aria-hidden />
                  <span>{t(item)}</span>
                  <ChoiceMark checked={checked} />
                </button>
              );
            })
          : offeredOrientations().map(item => {
              const Icon = symbols[item];
              return (
                <button
                  key={item}
                  type="button"
                  className="press journey-option"
                  aria-pressed={item === intent}
                  onClick={() =>
                    update({
                      managementIntent: item === intent ? undefined : item,
                    })
                  }
                >
                  <Icon size={22} aria-hidden />
                  <span>
                    {t(item)}
                    {item !== "undecided" && (
                      <small>{t(`${item}Detail`)}</small>
                    )}
                  </span>
                  <ChoiceMark checked={item === intent} />
                </button>
              );
            })}
      </div>
      {athlete ? (
        <p className="journey-info">
          <Mail size={21} aria-hidden />
          {t("invitation")}
        </p>
      ) : (
        intent && (
          <p className="journey-tip" aria-live="polite">
            {t(`${intent}Tip`)}
          </p>
        )
      )}
      <button
        type="button"
        className="press journey-details"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        {t(athlete ? "athleteExtras" : "captainExtras")}
        <ChevronDown size={19} aria-hidden />
      </button>
      {expanded && (
        <div className="journey-fields">
          {!athlete && (
            <SurveySelect
              value={draft.context}
              onSelect={context => update({ context })}
            />
          )}
          <SurveySelect
            country
            value={draft.nationality ?? ""}
            onSelect={nationality =>
              update({ nationality: nationality || undefined })
            }
          />
        </div>
      )}
    </>
  );
}
