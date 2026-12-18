"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Crown, Hourglass, Mail, ShieldCheck, Star } from "lucide-react";

import { useTranslations } from "next-intl";

import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { athleteProfileHref } from "@/lib/athlete-slug";
import { hasTeamHighlight } from "@/lib/attendance-sorting";
import type { StaffTitle } from "@/lib/staff-permissions";
import { cn } from "@/lib/utils";
import type { PlayerSkillSnapshot } from "@/types/teams";
import { CompactPlayer } from "./compact-player";
import { NationalityFlag } from "./nationality-flag";

export interface ArenaPlayerCardData {
  id: string | number;
  name: string;
  email?: string | null;
  role?: string;
  shirtNumber?: number | null;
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

const POSITION_TIER: Record<string, string> = {
  GK: "jb-tier-info",
  DEF: "jb-tier-warning",
  MID: "jb-tier-primary",
  FWD: "jb-tier-danger",
};

/** Only the team owner and staff wear the gold frame. */
export function isGoldLeadershipCard(player: ArenaPlayerCardData): boolean {
  return hasTeamHighlight(player);
}

export function resolvePlayerTier(player: ArenaPlayerCardData): string {
  if (isGoldLeadershipCard(player)) {
    return "jb-tier-highlight";
  }
  if (player.position && POSITION_TIER[player.position]) {
    return POSITION_TIER[player.position];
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

  const isOwner = Boolean(player.isTeamOwner || player.role === "owner");
  const isGoldCard = isGoldLeadershipCard(player);
  const ovrValue = player.selfRating ?? player.rating;
  const status =
    player.status === "rejected" || player.status === "unavailable"
      ? "refused"
      : player.status;
  const leadershipBadgeLabel = isOwner
    ? tStaff("owner")
    : player.staffTitle
      ? tStaff(`titles.${player.staffTitle}`)
      : null;
  const isTopPick = player.highlight || (ovrValue != null && ovrValue >= 8);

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
      className={cn("relative min-w-0 w-full", className)}
    >
      <CompactPlayer
        href={athleteProfileHref(player)}
        name={player.name}
        image={player.image}
        number={player.shirtNumber}
        position={player.position}
        rating={ovrValue == null ? null : Math.round(ovrValue * 10)}
        verified={player.isVerified}
        highlight={isGoldCard}
      >
        <div className="flex min-h-11 items-center gap-2 border-t border-white/20 px-3 text-xs font-bold">
          <div className="flex flex-1 flex-wrap items-center gap-2 py-2">
            {player.nationality && (
              <NationalityFlag nationality={player.nationality} size={19} />
            )}
            {isTopPick && (
              <Star
                size={15}
                aria-label={tBadges("highlight")}
                className="fill-amber-300 text-amber-300"
              />
            )}
            {leadershipBadgeLabel && (
              <span className="inline-flex items-center gap-1 text-amber-300">
                {isOwner ? (
                  <Crown size={15} aria-hidden />
                ) : (
                  <ShieldCheck size={15} aria-hidden />
                )}
                {leadershipBadgeLabel}
              </span>
            )}
            {!player.isVerified && (
              <span className="inline-flex items-center gap-1">
                <Hourglass size={13} aria-hidden />
                {tSquad("pendingValidation")}
              </span>
            )}
            <span className="text-slate-200">
              {tBadges(tBadges.has(status) ? status : "pending")}
            </span>
          </div>
          {onEmail && player.email && (
            <button
              type="button"
              className="press grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white/10 focus-visible:outline-2"
              onClick={() => onEmail(player)}
              aria-label={`${tSquad("email.open")}: ${player.name}`}
            >
              <Mail size={18} aria-hidden />
            </button>
          )}
        </div>
      </CompactPlayer>
    </motion.article>
  );
}
