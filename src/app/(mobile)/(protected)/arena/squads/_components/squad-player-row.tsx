"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ChevronRight, Clock, Mail } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { JbAvatar } from "@/components/arena/avatar";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import type { SquadPlayer } from "@/hooks/use-squad";
import { athleteProfileHref } from "@/lib/athlete-slug";
import { cn } from "@/lib/utils";

interface SquadPlayerRowProps {
  player: SquadPlayer;
  index: number;
  onEmail: (player: SquadPlayer) => void;
}

export function SquadPlayerRow({
  player,
  index,
  onEmail,
}: SquadPlayerRowProps) {
  const reduceMotion = useReducedMotion();
  const t = useTranslations("arenaSquad");
  const tStaff = useTranslations("teamStaff");

  const isOwner = Boolean(player.isTeamOwner || player.role === "owner");
  const leadershipLabel = isOwner
    ? tStaff("owner")
    : player.staffTitle
      ? tStaff(`titles.${player.staffTitle}`)
      : null;

  const ovrValue = player.selfRating ?? player.rating;
  const ovrDisplay = ovrValue == null ? null : Math.round(ovrValue * 10);

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.14,
        delay: reduceMotion ? 0 : Math.min(index, 12) * 0.02,
        ease: [0.4, 0, 0.2, 1],
      }}
      className={cn(
        "flex items-center gap-2 rounded-2xl border bg-arena-surface px-3 py-2.5 shadow-xs transition-colors hover:border-arena-primary/50",
        isOwner
          ? "border-amber-300/75 dark:border-amber-400/50"
          : "border-arena-border",
      )}
    >
      <Link
        href={athleteProfileHref(player)}
        className="press flex min-h-11 min-w-0 flex-1 items-center gap-3"
      >
        <span
          aria-hidden="true"
          className="jb-font-esports w-7 shrink-0 text-center text-xl font-bold tabular-nums text-arena-text"
        >
          {player.shirtNumber ?? "—"}
        </span>

        <JbAvatar
          image={player.image}
          name={player.name}
          size={40}
          id={player.id}
          verified={player.isVerified}
        />

        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[15px] font-bold leading-snug text-arena-text">
              {player.name}
            </span>
            {player.nationality && (
              <span className="shrink-0">
                <NationalityFlag nationality={player.nationality} size={14} />
              </span>
            )}
          </div>

          {(leadershipLabel || !player.isVerified || ovrDisplay != null) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {leadershipLabel && (
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide",
                    isOwner
                      ? "bg-amber-100 text-amber-900 dark:bg-amber-400/20 dark:text-amber-300"
                      : "bg-sky-100 text-sky-900 dark:bg-sky-400/20 dark:text-sky-200",
                  )}
                >
                  {leadershipLabel}
                </span>
              )}

              {!player.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                  <Clock size={10} strokeWidth={2.4} aria-hidden="true" />
                  <span>{t("status.pendingVerify")}</span>
                </span>
              )}

              {ovrDisplay != null && (
                <span className="text-[11px] font-bold tabular-nums text-arena-text-muted">
                  {ovrDisplay} OVR
                </span>
              )}
            </div>
          )}
        </div>
      </Link>

      {player.email && (
        <button
          type="button"
          onClick={() => onEmail(player)}
          aria-label={`${t("email.open")}: ${player.name}`}
          title={t("email.open")}
          className="press flex size-10 shrink-0 items-center justify-center rounded-xl text-arena-text-sec transition-colors hover:bg-arena-surface-el hover:text-arena-primary"
        >
          <Mail size={17} strokeWidth={1.9} aria-hidden="true" />
        </button>
      )}

      <Link
        href={athleteProfileHref(player)}
        aria-label={t("card.viewProfile")}
        className="press -mr-1 flex size-11 shrink-0 items-center justify-center rounded-lg text-arena-text-muted transition-colors hover:text-arena-text"
      >
        <ChevronRight size={17} strokeWidth={2} aria-hidden="true" />
      </Link>
    </motion.div>
  );
}
