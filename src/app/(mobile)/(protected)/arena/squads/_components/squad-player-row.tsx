import { motion, useReducedMotion } from "framer-motion";
import { Hourglass, Mail, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { JbAvatar } from "@/components/arena/avatar";
import { type BadgeStatus, JbBadge } from "@/components/arena/badge";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import type { SquadPlayer } from "@/hooks/use-squad";

interface SquadPlayerRowProps {
  player: SquadPlayer;
  index: number;
  onEmail: (player: SquadPlayer) => void;
}

function getBadgeStatus(playerStatus: SquadPlayer["status"]): BadgeStatus {
  return playerStatus === "new" ? ATTENDANCE_STATUS.PENDING : playerStatus;
}

export function SquadPlayerRow({
  player,
  index,
  onEmail,
}: SquadPlayerRowProps) {
  const reduceMotion = useReducedMotion();
  const t = useTranslations("arenaSquad");
  const tStaff = useTranslations("teamStaff");
  const statusKey = getBadgeStatus(player.status);

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.15,
        delay: reduceMotion ? 0 : index * 0.025,
        ease: [0.4, 0, 0.2, 1],
      }}
      className="relative flex items-center gap-2 rounded-[14px] border border-arena-border bg-arena-surface px-3 py-3 transition-all duration-150 hover:border-arena-primary/35 hover:bg-arena-surface-el/70"
    >
      <Link
        href={`/arena/squads/player/${player.id}`}
        className="press flex min-w-0 flex-1 items-center gap-3"
      >
        <JbAvatar
          image={player.image}
          name={player.name}
          size={46}
          id={player.id}
          badge={player.isVerified ? "verified" : null}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="truncate text-[14px] font-semibold text-arena-text">
              {player.name}
            </span>
            {player.highlight && (
              <Star
                size={12}
                className="shrink-0 text-arena-highlight"
                fill="currentColor"
                strokeWidth={0}
                aria-hidden="true"
              />
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            {player.staffTitle && (
              <span
                className="inline-flex items-center gap-1 rounded-[5px] border border-arena-info/30 bg-arena-info/10 px-1.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-arena-info"
                title={tStaff("badge")}
              >
                <ShieldCheck size={10} strokeWidth={2.2} aria-hidden="true" />
                <span className="sr-only">{tStaff("badge")}: </span>
                {tStaff(`titles.${player.staffTitle}`)}
              </span>
            )}
            {player.position && (
              <span className="rounded-[5px] border border-arena-border bg-arena-surface-el px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-arena-text-sec">
                {player.position}
              </span>
            )}
            {player.selfRating != null && (
              <span className="rounded-[5px] border border-arena-primary/30 bg-arena-primary/10 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-arena-primary">
                OVR {player.selfRating.toFixed(1)}
              </span>
            )}
            {player.rating != null && (
              <span className="flex items-center gap-0.5 text-[11px] font-bold text-arena-highlight">
                <Star
                  size={10}
                  fill="currentColor"
                  strokeWidth={0}
                  aria-hidden="true"
                />
                {player.rating % 1 === 0
                  ? player.rating.toFixed(0)
                  : player.rating.toFixed(1)}
              </span>
            )}
            {!player.isVerified && (
              <span className="inline-flex items-center gap-1 rounded-[5px] border border-arena-warning/25 bg-arena-warning/10 px-1.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-arena-warning">
                <Hourglass size={9} strokeWidth={2} aria-hidden="true" />
                {t("pendingValidation")}
              </span>
            )}
          </div>
        </div>

        <JbBadge status={statusKey} size="sm" />
      </Link>

      {player.email && (
        <button
          type="button"
          onClick={() => onEmail(player)}
          aria-label={t("email.open")}
          title={t("email.open")}
          className="press flex size-9 shrink-0 items-center justify-center rounded-xl border border-arena-border bg-arena-surface-el text-arena-text-sec transition-colors hover:border-arena-primary/40 hover:text-arena-primary"
        >
          <Mail size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    </motion.div>
  );
}
