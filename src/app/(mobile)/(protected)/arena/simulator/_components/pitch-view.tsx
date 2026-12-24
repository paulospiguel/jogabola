"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { PitchMarker } from "@/components/arena/pitch-marker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader } from "@/components/ui/loader";
import { LoadingAnnouncement } from "@/components/ui/page-loader";
import { cn } from "@/lib/utils";
import {
  type Formation,
  type Frame,
  type MatchFormatSettings,
  playerRole,
} from "../_simulation/match";

import {
  PlayerCard,
  PlayerPortrait,
  type PlayerSelection,
} from "./player-card";

const Pitch3d = dynamic(() => import("./pitch-3d"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center">
      <Loader size="md" className="text-arena-primary" />
      <LoadingAnnouncement />
    </div>
  ),
});

const HIT_MAX = 22;
const HIT_MIN = 4;

/**
 * Limits each token's touch area to a circle no larger than half the distance
 * to its nearest neighbour, so circles never overlap and a tap cannot select
 * the wrong player. Isolated tokens keep the full 44px target.
 */
function useTokenHitRadius(
  buttons: React.RefObject<(HTMLButtonElement | null)[]>,
  count: number,
) {
  useEffect(() => {
    const update = () => {
      const nodes = buttons.current.slice(0, count);
      const centers = nodes.map(node => {
        if (!node) return null;
        const r = node.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      centers.forEach((a, i) => {
        const node = nodes[i];
        if (!a || !node) return;
        let nearest = Number.POSITIVE_INFINITY;
        centers.forEach((b, j) => {
          if (i === j || !b) return;
          nearest = Math.min(nearest, Math.hypot(a.x - b.x, a.y - b.y));
        });
        const radius = Math.max(HIT_MIN, Math.min(HIT_MAX, nearest / 2));
        node.style.setProperty("--hit", `${radius.toFixed(1)}px`);
      });
    };
    update();
    const id = window.setInterval(update, 150);
    return () => window.clearInterval(id);
  }, [buttons, count]);
}

export function PitchView({
  frame,
  settings,
  onSelectPlayer,
  formation,
}: {
  frame: Frame;
  settings: MatchFormatSettings;
  onSelectPlayer: () => void;
  formation: Formation;
}) {
  const t = useTranslations("matchSimulator");
  const [view, setView] = useState<"three" | "top" | "two">("three");
  const [selection, setSelection] = useState<PlayerSelection | null>(null);
  const [open, setOpen] = useState(false);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  useTokenHitRadius(buttons, frame.players.length);
  const [unavailable, setUnavailable] = useState(false);
  const fail = useCallback(() => {
    setUnavailable(true);
    setView("two");
  }, []);

  return (
    <div>
      <div className="relative isolate aspect-[3/2] overflow-hidden rounded-xl bg-[#111e1b] sm:aspect-[2/1]">
        {view === "two" ? (
          <div className="absolute inset-[8%] rounded-sm border border-white/55 bg-[#326737]">
            <div className="absolute inset-y-0 left-1/2 border-white/55 border-l" />
            <div className="absolute top-1/2 left-1/2 aspect-square w-[17%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/55" />
            <div
              className="pointer-events-none absolute z-20 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow"
              style={{
                left: `${50 + (frame.ball.x / settings.length) * 100}%`,
                top: `${50 + (frame.ball.z / settings.width) * 100}%`,
              }}
            />
          </div>
        ) : (
          <Pitch3d
            frame={frame}
            settings={settings}
            overhead={view === "top"}
            onUnavailable={fail}
            buttons={buttons}
          />
        )}
        <div
          className={cn(
            "pointer-events-none absolute",
            view === "two" ? "inset-[8%]" : "inset-0",
          )}
        >
          {frame.players.map((player, index) => (
            <button
              key={`${view === "two"}-${player.side}-${player.number}`}
              type="button"
              aria-label={t("playerCard.trigger", {
                number: player.number,
                team: t(player.side === 0 ? "home" : "away"),
              })}
              aria-haspopup="dialog"
              onClick={event => {
                trigger.current = event.currentTarget;
                setSelection({
                  player,
                  slot: index % settings.players,
                  second: frame.second,
                });
                onSelectPlayer();
                setOpen(true);
              }}
              ref={node => {
                buttons.current[index] = node;
              }}
              className={cn(
                "press pointer-events-none absolute grid size-8 after:pointer-events-auto after:absolute after:-inset-1.5 after:content-[''] after:[clip-path:circle(var(--hit,22px))] -translate-x-1/2 -translate-y-1/2 justify-items-center rounded-full hover:bg-black/30 focus-visible:bg-black/40 focus-visible:outline-2 focus-visible:outline-white",
                view === "two"
                  ? "place-items-center hover:z-10 focus-visible:z-10"
                  : "invisible content-start pt-0.5",
              )}
              style={
                view === "two"
                  ? {
                      left: `${50 + (player.x / settings.length) * 100}%`,
                      top: `${50 + (player.z / settings.width) * 100}%`,
                    }
                  : undefined
              }
            >
              {view === "two" ? (
                <PitchMarker
                  name={t("player", { number: player.number })}
                  number={player.number}
                  away={player.side !== 0}
                  size={32}
                >
                  <PlayerPortrait
                    marker
                    number={player.number}
                    side={player.side}
                  />
                </PitchMarker>
              ) : (
                <span
                  className={cn(
                    "grid size-4 place-items-center rounded-full font-display text-xs font-bold leading-none text-[#04114a] shadow-sm ring-1 ring-[#04114a]",
                    player.side === 0 ? "bg-[#c6ff00]" : "bg-[#ff9757]",
                  )}
                >
                  {player.number}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <fieldset className="mt-2 flex flex-wrap items-center gap-1">
        <legend className="sr-only">{t("view")}</legend>
        {(["three", "top", "two"] as const).map(option => (
          <button
            key={option}
            type="button"
            disabled={unavailable && option !== "two"}
            aria-pressed={view === option}
            onClick={() => setView(option)}
            className="press min-h-11 rounded-lg px-3 text-sm text-arena-text-sec aria-pressed:bg-arena-primary/10 aria-pressed:text-arena-primary disabled:opacity-40"
          >
            {t(`views.${option}`)}
          </button>
        ))}
        {unavailable && (
          <output className="text-sm text-arena-text-sec">
            {t("fallback")}
          </output>
        )}
      </fieldset>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="w-[calc(100%-2rem)] max-w-sm rounded-xl"
          onCloseAutoFocus={event => {
            event.preventDefault();
            trigger.current?.focus();
          }}
        >
          {selection && (
            <>
              <DialogTitle>
                {t("player", { number: selection.player.number })}
              </DialogTitle>
              <DialogDescription>{t("playerCard.fictional")}</DialogDescription>
              <PlayerCard
                {...selection}
                role={playerRole(
                  selection.player.side === 0
                    ? formation
                    : settings.formations[1],
                  selection.slot,
                )}
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
