"use client";

import { motion } from "framer-motion";
import {
  Check,
  CircleDot,
  Copy,
  Home,
  Plus,
  RectangleVertical,
  Share2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import QRCode from "react-qr-code";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Cta } from "@/components/arena/cta";
import { useAnalytics } from "@/providers/analytics";
import { formatMinute } from "./format";
import { encodeResult, resultText } from "./share";
import { onColor } from "./team-color";
import type { Match, TeamSide } from "./types";
import { score } from "./use-match-store";

interface GroupedGoal {
  key: string;
  team: TeamSide;
  playerId: string;
  atSecs: number[];
}

function buildDistinctAbbr(
  name: string,
  otherName: string,
  side: TeamSide,
): string {
  const clean = name.trim();
  const other = otherName.trim();
  const prefix = clean.slice(0, 3);
  if (prefix && prefix.toLowerCase() !== other.slice(0, 3).toLowerCase()) {
    return prefix;
  }

  // Find the first differing non-space character to disambiguate shared prefixes (e.g. "Equipa 1" vs "Equipa 2").
  const maxLen = Math.max(clean.length, other.length);
  for (let idx = 0; idx < maxLen; idx += 1) {
    const ch = clean[idx];
    const otherCh = other[idx];
    if (ch?.toLowerCase() !== otherCh?.toLowerCase()) {
      if (ch && !/\s/.test(ch)) {
        const stem = clean.replace(/\s+/g, "").slice(0, 2) || side;
        return idx < 2 ? clean.slice(0, 3) : `${stem}${ch}`;
      }
      break;
    }
  }

  const stem = clean.replace(/\s+/g, "").slice(0, 2);
  return stem ? `${stem}·${side}` : side;
}

function buildTeamAbbreviations(
  teamAName: string,
  teamBName: string,
): Record<TeamSide, string> {
  const abbrA = buildDistinctAbbr(teamAName, teamBName, "A");
  const abbrB = buildDistinctAbbr(teamBName, teamAName, "B");
  if (abbrA.toLowerCase() !== abbrB.toLowerCase()) {
    return { A: abbrA, B: abbrB };
  }
  const stemA = teamAName.trim().replace(/\s+/g, "").slice(0, 2);
  const stemB = teamBName.trim().replace(/\s+/g, "").slice(0, 2);
  return {
    A: stemA ? `${stemA}·A` : "A",
    B: stemB ? `${stemB}·B` : "B",
  };
}

function groupMatchGoals(match: Match): GroupedGoal[] {
  const groups = new Map<string, GroupedGoal>();
  const sortedGoals = [...match.events]
    .filter(e => e.type === "goal")
    .sort((a, b) => a.atSec - b.atSec);

  for (const goal of sortedGoals) {
    const key = `${goal.team}:${goal.playerId}`;
    const existing = groups.get(key);
    if (existing) {
      existing.atSecs.push(goal.atSec);
    } else {
      groups.set(key, {
        key,
        team: goal.team,
        playerId: goal.playerId,
        atSecs: [goal.atSec],
      });
    }
  }

  return [...groups.values()];
}

export function SummaryModal({
  match,
  onClose,
  onNewGame,
  onHome,
}: {
  match: Match;
  onClose: () => void;
  onNewGame: () => void;
  onHome: () => void;
}) {
  const tGoals = useTranslations("arenaAthleteProfile.stats");
  const tCards = useTranslations("arenaSquad.view");
  const tTimeline = useTranslations("timer.match.timeline");
  const tMatchControls = useTranslations("timer.match.controls");
  const tSummary = useTranslations("timer.match.summary");
  const tChampion = useTranslations("Tournament.view.champion");
  const tCommon = useTranslations("common");
  const s = score(match);
  const { logEvent } = useAnalytics();
  const [copied, setCopied] = useState(false);

  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/timer/resultado?d=${encodeResult(match)}`;
  }, [match]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${resultText(match)}\n${shareUrl}`);
      logEvent("timer_result_shared", undefined, { method: "copy" });
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  }

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: tSummary("shareTitle"),
          text: resultText(match),
          url: shareUrl,
        });
        logEvent("timer_result_shared", undefined, { method: "web_share" });
        return;
      } catch {
        /* user cancelled — fall through */
      }
    }
    copy();
  }

  const groupedGoals = useMemo(() => groupMatchGoals(match), [match]);
  const cards = useMemo(
    () =>
      [...match.events]
        .filter(e => e.type === "card")
        .sort((a, b) => a.atSec - b.atSec),
    [match.events],
  );
  const teamAbbr = useMemo(
    () => buildTeamAbbreviations(match.teams.A.name, match.teams.B.name),
    [match.teams.A.name, match.teams.B.name],
  );

  return (
    <BottomSheet onClose={onClose} title={tSummary("title")}>
      <div className="flex flex-col gap-4 overflow-y-auto">
        {/* result */}
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="flex items-center justify-center gap-4 rounded-[18px] border border-arena-border bg-arena-surface py-5"
        >
          <div className="flex flex-col items-center gap-1">
            <span
              className="grid size-9 place-items-center rounded-lg text-sm font-extrabold"
              style={{
                background: match.teams.A.color,
                color: onColor(match.teams.A.color),
              }}
            >
              {match.teams.A.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="max-w-[80px] truncate text-xs font-bold text-arena-text-sec">
              {match.teams.A.name}
            </span>
          </div>
          <span className="font-sora text-4xl font-extrabold tabular-nums text-arena-text">
            {s.A} <span className="text-arena-text-muted">-</span> {s.B}
          </span>
          <div className="flex flex-col items-center gap-1">
            <span
              className="grid size-9 place-items-center rounded-lg text-sm font-extrabold"
              style={{
                background: match.teams.B.color,
                color: onColor(match.teams.B.color),
              }}
            >
              {match.teams.B.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="max-w-[80px] truncate text-xs font-bold text-arena-text-sec">
              {match.teams.B.name}
            </span>
          </div>
        </motion.div>

        {groupedGoals.length > 0 && (
          <section className="flex flex-col gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-arena-text-muted">
              {tGoals("goals")}
            </h3>
            <div className="flex flex-col gap-1.5">
              {groupedGoals.map(group => {
                const player = match.teams[group.team].players.find(
                  x => x.id === group.playerId,
                );
                const isMulti = group.atSecs.length > 1;
                return (
                  <div
                    key={group.key}
                    className="flex items-center gap-2 text-sm"
                  >
                    <span className="w-8 shrink-0 font-mono text-xs text-arena-text-muted">
                      {formatMinute(group.atSecs[0])}
                    </span>
                    <CircleDot
                      aria-hidden="true"
                      size={14}
                      className="shrink-0 text-arena-primary"
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-semibold text-arena-text">
                        {player?.name ?? tMatchControls("goal")}
                        {isMulti && (
                          <span className="ml-1.5 font-bold text-arena-primary">
                            ×{group.atSecs.length}
                          </span>
                        )}
                      </span>
                      {isMulti && (
                        <span className="truncate font-mono text-xs text-arena-text-muted">
                          {group.atSecs
                            .map(atSec => formatMinute(atSec))
                            .join(" · ")}
                        </span>
                      )}
                    </div>
                    <span
                      className="ml-auto shrink-0 text-xs font-bold"
                      style={{ color: match.teams[group.team].color }}
                    >
                      {teamAbbr[group.team]}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {cards.length > 0 && (
          <section className="flex flex-col gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-arena-text-muted">
              {tCards("cards")}
            </h3>
            <div className="flex flex-col gap-1.5">
              {cards.map(cardEvent => {
                const player = match.teams[cardEvent.team].players.find(
                  x => x.id === cardEvent.playerId,
                );
                const isRed = cardEvent.card === "red";
                return (
                  <div
                    key={cardEvent.id}
                    className="flex items-center gap-2 text-sm"
                  >
                    <span className="w-8 shrink-0 font-mono text-xs text-arena-text-muted">
                      {formatMinute(cardEvent.atSec)}
                    </span>
                    <RectangleVertical
                      aria-hidden="true"
                      size={14}
                      className={`shrink-0 ${
                        isRed ? "text-arena-danger" : "text-arena-highlight"
                      }`}
                    />
                    <span className="min-w-0 flex-1 truncate font-semibold text-arena-text">
                      {player?.name ??
                        tTimeline("cardForTeam", {
                          team: match.teams[cardEvent.team].name,
                        })}
                    </span>
                    <span
                      className="ml-auto shrink-0 text-xs font-bold"
                      style={{ color: match.teams[cardEvent.team].color }}
                    >
                      {teamAbbr[cardEvent.team]}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* share */}
        <div className="flex items-center gap-3 rounded-[16px] border border-arena-border bg-arena-surface p-3">
          {shareUrl && (
            <div className="rounded-lg bg-arena-surface-el p-1.5 text-arena-primary">
              <QRCode
                value={shareUrl}
                size={76}
                bgColor="transparent"
                fgColor="currentColor"
              />
            </div>
          )}
          <div className="flex flex-1 flex-col gap-2">
            <Cta size="sm" fullWidth onClick={share}>
              <Share2 aria-hidden="true" size={15} className="mr-1.5" />{" "}
              {tChampion("share")}
            </Cta>
            <Cta size="sm" variant="secondary" fullWidth onClick={copy}>
              {copied ? (
                <Check
                  aria-hidden="true"
                  size={15}
                  className="mr-1.5 text-arena-primary"
                />
              ) : (
                <Copy aria-hidden="true" size={15} className="mr-1.5" />
              )}
              {copied ? tChampion("copied") : tSummary("copyResult")}
            </Cta>
          </div>
        </div>

        <div className="flex gap-2">
          <Cta variant="secondary" className="flex-1" onClick={onHome}>
            <Home aria-hidden="true" size={16} className="mr-1.5" />{" "}
            {tCommon("home")}
          </Cta>
          <Cta className="flex-1" onClick={onNewGame}>
            <Plus aria-hidden="true" size={16} className="mr-1.5" />{" "}
            {tSummary("newMatch")}
          </Cta>
        </div>
      </div>
    </BottomSheet>
  );
}
