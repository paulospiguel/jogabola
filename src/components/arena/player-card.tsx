"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { athleteProfileHref } from "@/lib/athlete-slug";
import { hasTeamHighlight } from "@/lib/attendance-sorting";
import type { StaffTitle } from "@/lib/staff-permissions";
import { cn } from "@/lib/utils";
import type { PlayerSkillSnapshot } from "@/types/teams";
import { ClubCard, type ClubCardData } from "./club-card";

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

/** Only the team owner and staff wear the highlighted card treatment. */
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
  teamName?: string | null;
  teamLogo?: string | null;
  teamColor?: string | null;
  teamAccentColor?: string | null;
  onEmail?: (player: T) => void;
  className?: string;
}

export function ArenaPlayerCard<
  T extends ArenaPlayerCardData = ArenaPlayerCardData,
>({
  player,
  index = 0,
  teamName,
  teamLogo,
  teamColor,
  teamAccentColor,
  onEmail,
  className,
}: ArenaPlayerCardProps<T>) {
  const reduceMotion = useReducedMotion();
  const tSquad = useTranslations("arenaSquad");
  const tCommon = useTranslations("common");
  const tStaff = useTranslations("teamStaff");

  const isOwner = Boolean(player.isTeamOwner || player.role === "owner");
  const isStaff = !isOwner && Boolean(player.staffTitle);
  const ovrValue = player.selfRating ?? player.rating;
  const positionLabel =
    player.position && tCommon.has(`positions.${player.position}`)
      ? tCommon(`positions.${player.position}`)
      : player.position;

  const roleLabel = isOwner
    ? tStaff("owner")
    : player.staffTitle
      ? tStaff(`titles.${player.staffTitle}`)
      : !player.isVerified
        ? tSquad("status.pendingVerify")
        : null;

  const roleTone = isOwner
    ? ("owner" as const)
    : isStaff
      ? ("staff" as const)
      : !player.isVerified
        ? ("pending" as const)
        : null;

  const clubCardData: ClubCardData = {
    name: player.name,
    team: teamName ?? undefined,
    teamLogo: teamLogo ?? undefined,
    color: teamColor ?? undefined,
    accentColor: teamAccentColor ?? undefined,
    image: player.image,
    nationality: player.nationality,
    position: positionLabel,
    number: player.shirtNumber,
    overall: ovrValue == null ? null : Math.round(ovrValue * 10),
    games: player.games,
    goals: player.goals,
    assists: player.assists,
    roleLabel,
    roleTone,
    skills: player.skills
      ? {
          ...player.skills,
          goalkeeping: player.skills.goalkeeping ?? undefined,
        }
      : null,
  };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={
        reduceMotion ? undefined : { y: -2, transition: { duration: 0.16 } }
      }
      whileTap={reduceMotion ? undefined : { scale: 0.985 }}
      transition={{
        duration: 0.18,
        delay: reduceMotion ? 0 : Math.min(index * 0.025, 0.2),
        ease: [0.4, 0, 0.2, 1],
      }}
      className={cn("relative min-w-0", className)}
    >
      <Link
        href={athleteProfileHref(player)}
        aria-label={`${tSquad("card.viewProfile")}: ${player.name}`}
        className="press absolute inset-0 z-0 rounded-arena-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arena-primary"
      />
      <ClubCard
        player={clubCardData}
        side="front"
        className="pointer-events-none relative z-[1]"
        onEmail={onEmail && player.email ? () => onEmail(player) : undefined}
        emailLabel={`${tSquad("email.open")}: ${player.name}`}
      />
    </motion.div>
  );
}
