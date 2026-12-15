"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Crown, Hourglass, Mail, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { JbIcon, type JbIconName } from "@/components/icons/jb/jb-icon";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { athleteProfileHref } from "@/lib/athlete-slug";
import { hasTeamHighlight } from "@/lib/attendance-sorting";
import type { StaffTitle } from "@/lib/staff-permissions";
import { cn } from "@/lib/utils";
import type { PlayerSkillSnapshot } from "@/types/teams";
import { JbAvatar } from "./avatar";
import { NationalityFlag } from "./nationality-flag";

export interface ArenaPlayerCardData {
  id: string | number;
  name: string;
  email?: string | null;
  role?: string;
  position?: string | null;
  status: string;
  rating?: number | null;
  selfRating?: number | null;
  highlight?: boolean;
  isTeamOwner?: boolean;
  isTeamStaff?: boolean;
  isTeamMember?: boolean;
  isVerified?: boolean | null;
  nationality?: string | null;
  image?: string | null;
  staffTitle?: StaffTitle | null;
  games?: number | null;
  goals?: number | null;
  assists?: number | null;
  skills?: PlayerSkillSnapshot | null;
}

type SkillKey = keyof PlayerSkillSnapshot;
type HexValue = number | string | null | undefined;

const SKILL_KEYS_BY_POSITION: Record<string, readonly SkillKey[]> = {
  GK: ["goalkeeping", "defense", "passing"],
  DEF: ["defense", "physical", "pace"],
  MID: ["passing", "technique", "pace"],
  FWD: ["finishing", "pace", "technique"],
};

const DEFAULT_SKILL_KEYS: readonly SkillKey[] = [
  "passing",
  "technique",
  "pace",
];

const POSITION_META: Record<
  string,
  { icon: JbIconName; tier: string; badgeCls: string }
> = {
  GK: {
    icon: "glove",
    tier: "jb-tier-info",
    badgeCls: "border-arena-info/40 bg-arena-info/15 text-arena-info",
  },
  DEF: {
    icon: "defend",
    tier: "jb-tier-warning",
    badgeCls: "border-arena-warning/40 bg-arena-warning/15 text-arena-warning",
  },
  MID: {
    icon: "pass",
    tier: "jb-tier-primary",
    badgeCls: "border-arena-primary/40 bg-arena-primary/15 text-arena-primary",
  },
  FWD: {
    icon: "shot",
    tier: "jb-tier-danger",
    badgeCls: "border-arena-danger/40 bg-arena-danger/15 text-arena-danger",
  },
};

/** Only the team owner and staff wear the gold frame. */
export function isGoldLeadershipCard(player: ArenaPlayerCardData): boolean {
  return hasTeamHighlight(player);
}

export function resolvePlayerTier(player: ArenaPlayerCardData): string {
  if (isGoldLeadershipCard(player)) {
    return "jb-tier-highlight";
  }
  if (player.position && POSITION_META[player.position]) {
    return POSITION_META[player.position].tier;
  }
  if (player.status === ATTENDANCE_STATUS.CONFIRMED) return "jb-tier-primary";
  if (player.status === ATTENDANCE_STATUS.RESERVE) return "jb-tier-warning";
  if (
    player.status === "refused" ||
    player.status === ATTENDANCE_STATUS.REJECTED
  ) {
    return "jb-tier-danger";
  }
  return "jb-tier-neutral";
}

function resolveStatusPill(status: string): {
  key: string;
  cls: string;
  dotCls: string;
} {
  switch (status) {
    case ATTENDANCE_STATUS.CONFIRMED:
      return {
        key: "confirmed",
        cls: "border-arena-success/40 bg-arena-success/18 text-arena-success",
        dotCls: "bg-arena-success",
      };
    case ATTENDANCE_STATUS.RESERVE:
      return {
        key: "reserve",
        cls: "border-arena-warning/40 bg-arena-warning/18 text-arena-warning",
        dotCls: "bg-arena-warning",
      };
    case "refused":
    case ATTENDANCE_STATUS.REJECTED:
      return {
        key: "refused",
        cls: "border-arena-danger/40 bg-arena-danger/18 text-arena-danger",
        dotCls: "bg-arena-danger",
      };
    default:
      return {
        key: "pending",
        cls: "border-arena-border bg-arena-surface-el/90 text-arena-text-sec",
        dotCls: "bg-arena-text-sec",
      };
  }
}

/**
 * Portuguese-friendly two-line split:
 * "João Pedro da Silva" -> first "João", last "SILVA".
 * "Tiago Mendes" -> first "Tiago", last "MENDES".
 * Single names keep `first` empty so the surname takes the headline cleanly.
 */
function splitName(name: string): { first: string; last: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { first: "", last: parts[0] ?? name };
  return { first: parts[0], last: parts[parts.length - 1] };
}

function formatOvr(value: number | null | undefined): string {
  if (value == null) return "—";
  return Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1);
}

/** Highlights the highest positive numeric attribute in the triad (ties favor index 0 = position's signature skill). */
function resolveHighlightStatIndex(
  stats: ReadonlyArray<{ value: HexValue }>,
): number {
  let bestIndex = -1;
  let bestNumeric = 0;
  for (let i = 0; i < stats.length; i += 1) {
    const raw = stats[i].value;
    let numeric = Number.NaN;
    if (typeof raw === "number") {
      numeric = raw;
    } else if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (trimmed !== "" && trimmed !== "—") {
        numeric = Number(trimmed);
      }
    }
    if (!Number.isNaN(numeric) && numeric > bestNumeric) {
      bestNumeric = numeric;
      bestIndex = i;
    }
  }
  return bestIndex;
}

function HexStat({
  value,
  label,
  title,
  highlight,
}: {
  value: HexValue;
  label: string;
  title?: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col items-center" title={title}>
      <span
        className={cn(
          "inline-flex",
          highlight && "drop-shadow-[0_4px_12px_rgba(124,255,79,0.28)]",
        )}
      >
        <span
          className={cn(
            "jb-hex flex size-8 items-center justify-center p-[1px] sm:size-10",
            highlight ? "bg-arena-primary" : "bg-arena-border/85",
          )}
        >
          <span
            className={cn(
              "jb-hex jb-stat-value flex size-full items-center justify-center text-[12px] leading-none not-italic sm:text-[14px]",
              highlight
                ? "bg-arena-primary text-arena-bg"
                : "bg-arena-surface-el text-arena-text",
            )}
          >
            {value ?? "—"}
          </span>
        </span>
      </span>
      <span className="mt-1.5 text-[10px] leading-none font-extrabold uppercase tracking-[0.12em] text-arena-text-sec">
        {label}
      </span>
    </div>
  );
}

export interface ArenaPlayerCardProps<
  T extends ArenaPlayerCardData = ArenaPlayerCardData,
> {
  player: T;
  index?: number;
  onEmail?: (player: T) => void;
  className?: string;
}

export function ArenaPlayerCard<
  T extends ArenaPlayerCardData = ArenaPlayerCardData,
>({ player, index = 0, onEmail, className }: ArenaPlayerCardProps<T>) {
  const reduceMotion = useReducedMotion();
  const tSquad = useTranslations("arenaSquad");
  const tStaff = useTranslations("teamStaff");
  const tBadges = useTranslations("arenaBadges");
  const tCommon = useTranslations("common");

  const isOwner = Boolean(player.isTeamOwner || player.role === "owner");
  const isGoldCard = isGoldLeadershipCard(player);
  const tierClass = resolvePlayerTier(player);
  const posMeta = player.position ? POSITION_META[player.position] : null;
  const statusPill = resolveStatusPill(player.status);
  const ovrValue = player.selfRating ?? player.rating;
  const { first, last } = splitName(player.name);
  const positionLabel =
    player.position && tCommon.has(`positions.${player.position}`)
      ? tCommon(`positions.${player.position}`)
      : player.position;
  const leadershipBadgeLabel = isOwner
    ? tStaff("owner")
    : player.staffTitle
      ? tStaff(`titles.${player.staffTitle}`)
      : null;
  const isTopPick = player.highlight || (ovrValue != null && ovrValue >= 8);

  const skillKeys =
    (player.position && SKILL_KEYS_BY_POSITION[player.position]) ||
    DEFAULT_SKILL_KEYS;
  const hasSeasonStats =
    player.games != null || player.goals != null || player.assists != null;

  const stats: Array<{
    key: string;
    label: string;
    title?: string;
    value: HexValue;
  }> = player.skills
    ? skillKeys.map(key => ({
        key,
        label: tSquad(`card.attrs.${key}`),
        value: player.skills?.[key] ?? "—",
      }))
    : hasSeasonStats
      ? [
          {
            key: "games",
            label: tSquad("card.gamesShort"),
            value: player.games,
          },
          {
            key: "goals",
            label: tSquad("card.goalsShort"),
            value: player.goals,
          },
          {
            key: "assists",
            label: tSquad("card.assistsShort"),
            value: player.assists,
          },
        ]
      : [
          {
            key: "ovr",
            label: "OVR",
            title: tSquad("card.ovrTooltip"),
            value: formatOvr(ovrValue),
          },
          {
            key: "position",
            label: tSquad("card.positionShort"),
            value: player.position ?? "—",
          },
          {
            key: "games",
            label: tSquad("card.gamesShort"),
            value: player.games,
          },
        ];

  const highlightIndex = resolveHighlightStatIndex(stats);

  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={
        reduceMotion ? undefined : { y: -3, transition: { duration: 0.16 } }
      }
      whileTap={reduceMotion ? undefined : { scale: 0.985 }}
      transition={{
        duration: 0.2,
        delay: reduceMotion ? 0 : Math.min(index * 0.03, 0.24),
        ease: [0.4, 0, 0.2, 1],
      }}
      className={cn(
        "jb-player-banner-wrap group mx-auto w-full max-w-[260px]",
        tierClass,
        isGoldCard && "jb-player-banner-gold",
        className,
      )}
    >
      <div className="jb-player-banner-frame">
        <div className="jb-player-banner min-h-[304px] sm:min-h-[322px]">
          {/* Subtle tier-tinted crest jewel at the shield apex */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[6px] left-1/2 z-10 size-1.5 -translate-x-1/2 rotate-45 opacity-80"
            style={{ backgroundColor: "var(--jb-tier)" }}
          />

          {/* Top visual stage — padded strictly below the 16px top chamfer */}
          <div className="jb-player-banner-visual relative px-2.5 pt-[24px] pb-4 sm:px-3.5">
            <div className="relative z-10 flex items-start justify-between gap-1.5">
              <span
                className={cn(
                  "inline-flex max-w-[70%] items-center gap-1 truncate rounded-full border px-2 py-0.5 text-[10px] leading-tight font-extrabold tracking-wide uppercase sm:gap-1.5 sm:px-2.5 sm:tracking-wider",
                  statusPill.cls,
                )}
              >
                <span
                  className={cn(
                    "hidden size-1.5 shrink-0 rounded-full sm:inline-block",
                    statusPill.dotCls,
                  )}
                />
                <span className="truncate">{tBadges(statusPill.key)}</span>
              </span>

              <div className="shrink-0 text-center">
                <span className="jb-stat-value block pr-0.5 text-[20px] leading-none text-arena-text sm:text-[26px]">
                  {formatOvr(ovrValue)}
                </span>
                <abbr
                  title={tSquad("card.ovrTooltip")}
                  className="mt-1 block cursor-help text-[10px] leading-none font-extrabold tracking-[0.16em] text-arena-text-sec uppercase no-underline"
                >
                  OVR
                </abbr>
              </div>
            </div>

            {/* Clean centered avatar spotlight with nationality medallion on bottom-left rim */}
            <div className="relative z-10 mt-3 flex justify-center">
              {/* `flex` (not block): a verified avatar renders an inline-flex wrapper, which in a block parent sits on a text baseline and adds descender space under the photo. */}
              <div className="jb-player-avatar-ring relative flex items-center justify-center rounded-full p-1 transition-transform duration-200 group-hover:scale-[1.04]">
                <JbAvatar
                  id={player.id}
                  name={player.name}
                  image={player.image}
                  size={60}
                  fallbackStyle="neutral"
                  verified={player.isVerified}
                />
                <NationalityFlag
                  nationality={player.nationality}
                  size={20}
                  className="pointer-events-none absolute -bottom-1 -left-1 z-10 shadow-none ring-0"
                />
              </div>
            </div>

            {onEmail && player.email && (
              <button
                type="button"
                onClick={event => {
                  event.preventDefault();
                  event.stopPropagation();
                  onEmail(player);
                }}
                aria-label={tSquad("email.open")}
                title={tSquad("email.open")}
                className="press group/email absolute right-0 bottom-0.5 z-20 flex size-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arena-primary sm:right-2 sm:bottom-2 sm:size-9 sm:min-h-0 sm:min-w-0"
              >
                <span className="flex size-7 items-center justify-center rounded-lg border border-arena-border bg-arena-bg/85 text-arena-text-sec backdrop-blur-sm transition-colors group-hover/email:border-arena-primary/50 group-hover/email:text-arena-primary sm:size-8">
                  <Mail size={13} strokeWidth={2} aria-hidden="true" />
                </span>
              </button>
            )}
          </div>

          {/* Identity + badges + 3-hex triad — balanced vertical rhythm & clear 16px tail margin */}
          <div className="relative flex flex-1 flex-col items-center px-2.5 pt-2.5 pb-[26px] text-center sm:px-3.5">
            <div className="w-full min-w-0">
              <p
                className="min-h-[15px] truncate text-[11.5px] leading-tight font-medium text-arena-text-sec italic"
                aria-hidden={!first}
              >
                {first || "\u00A0"}
              </p>
              <div className="mt-0.5 flex items-center justify-center gap-1">
                <h3 className="jb-font-esports truncate text-[16px] leading-tight font-black tracking-[0.02em] text-arena-text uppercase transition-colors group-hover:text-arena-primary sm:text-[17px]">
                  {last}
                </h3>
                {isTopPick && (
                  <Star
                    size={12}
                    className="shrink-0 text-arena-highlight"
                    fill="currentColor"
                    strokeWidth={0}
                    aria-hidden="true"
                  />
                )}
              </div>
            </div>

            <div className="mt-2.5 mb-3.5 flex min-h-[22px] w-full flex-wrap items-center justify-center gap-1">
              {player.position && (
                <span
                  className={cn(
                    "inline-flex max-w-full min-w-0 items-center gap-1 rounded-[6px] border px-2 py-0.5 text-[10px] leading-tight font-extrabold tracking-wider uppercase",
                    posMeta?.badgeCls ??
                      "border-arena-border bg-arena-surface-el text-arena-text-sec",
                  )}
                >
                  {posMeta && (
                    <JbIcon
                      name={posMeta.icon}
                      size={11}
                      className="shrink-0"
                    />
                  )}
                  <span className="truncate">{positionLabel}</span>
                </span>
              )}
              {leadershipBadgeLabel && (
                <span className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-[6px] border border-arena-highlight/45 bg-arena-highlight/15 px-2 py-0.5 text-[10px] leading-tight font-extrabold tracking-wider text-arena-highlight uppercase">
                  {isOwner ? (
                    <Crown
                      size={11}
                      strokeWidth={2.3}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShieldCheck
                      size={11}
                      strokeWidth={2.3}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span className="truncate">{leadershipBadgeLabel}</span>
                </span>
              )}
              {!player.isVerified && (
                <span className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-[6px] border border-arena-warning/35 bg-arena-warning/14 px-2 py-0.5 text-[10px] leading-tight font-extrabold tracking-wider text-arena-warning uppercase">
                  <Hourglass
                    size={10}
                    strokeWidth={2.2}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {tSquad("pendingValidation")}
                  </span>
                </span>
              )}
            </div>

            <div className="mt-auto flex w-full items-end justify-center gap-1.5 border-t border-arena-border/55 pt-3.5 sm:gap-3">
              {stats.map((stat, statIndex) => (
                <HexStat
                  key={stat.key}
                  value={stat.value}
                  label={stat.label}
                  title={stat.title}
                  highlight={statIndex === highlightIndex}
                />
              ))}
            </div>
          </div>

          {/* Full-card link sits under the mail button (z-20). */}
          <Link
            href={athleteProfileHref(player)}
            aria-label={`${tSquad("card.viewProfile")}: ${player.name}`}
            className="absolute inset-0 z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-arena-primary"
          />
        </div>
      </div>
    </motion.article>
  );
}
