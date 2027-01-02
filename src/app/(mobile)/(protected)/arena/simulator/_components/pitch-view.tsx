"use client";

import { Minus, Plus, RotateCcw } from "lucide-react";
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
const ZOOM_MIN = 1;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.5;
const DOUBLE_TAP_ZOOM = 2;

type Zoom = { scale: number; x: number; y: number };
const NO_ZOOM: Zoom = { scale: 1, x: 0, y: 0 };

/** Keeps the zoomed field covering its frame so no empty edge shows. */
function clampZoom(zoom: Zoom, width: number, height: number): Zoom {
  const scale = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom.scale));
  const maxX = ((scale - 1) * width) / 2;
  const maxY = ((scale - 1) * height) / 2;
  return {
    scale,
    x: Math.min(maxX, Math.max(-maxX, zoom.x)),
    y: Math.min(maxY, Math.max(-maxY, zoom.y)),
  };
}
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
  const frameRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<Zoom>(NO_ZOOM);
  const [gesturing, setGesturing] = useState(false);
  /** Re-render the 3D canvas at higher resolution once zoom settles. */
  const [sharpness, setSharpness] = useState(1);
  useEffect(() => {
    if (gesturing) return;
    const id = window.setTimeout(
      () => setSharpness(Math.round(zoom.scale * 2) / 2),
      150,
    );
    return () => window.clearTimeout(id);
  }, [zoom.scale, gesturing]);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{
    distance: number;
    scale: number;
    x: number;
    y: number;
    midX: number;
    midY: number;
  } | null>(null);

  const applyZoom = useCallback((next: (current: Zoom) => Zoom) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return;
    setZoom(current => clampZoom(next(current), rect.width, rect.height));
  }, []);

  /** Zooms keeping the point under (cx, cy), relative to the frame centre, fixed. */
  const zoomAt = useCallback(
    (scale: number, cx: number, cy: number) =>
      applyZoom(current => {
        const target = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, scale));
        const ratio = target / current.scale;
        return {
          scale: target,
          x: cx - (cx - current.x) * ratio,
          y: cy - (cy - current.y) * ratio,
        };
      }),
    [applyZoom],
  );

  const onPointerDownCapture = (event: React.PointerEvent) => {
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    const points = [...pointers.current.values()];
    if (points.length === 2) {
      const [a, b] = points;
      gesture.current = {
        distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        scale: zoom.scale,
        x: zoom.x,
        y: zoom.y,
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
      };
      setGesturing(true);
    } else if (points.length === 1 && zoom.scale > 1) {
      gesture.current = {
        distance: 0,
        scale: zoom.scale,
        x: zoom.x,
        y: zoom.y,
        midX: event.clientX,
        midY: event.clientY,
      };
      setGesturing(true);
    }
  };

  const onPointerMoveCapture = (event: React.PointerEvent) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    const start = gesture.current;
    const rect = frameRef.current?.getBoundingClientRect();
    if (!start || !rect) return;
    const points = [...pointers.current.values()];
    const centreX = rect.left + rect.width / 2 - zoom.x;
    const centreY = rect.top + rect.height / 2 - zoom.y;
    if (points.length >= 2 && start.distance > 0) {
      const [a, b] = points;
      const scale = Math.min(
        ZOOM_MAX,
        Math.max(
          ZOOM_MIN,
          (start.scale * Math.hypot(a.x - b.x, a.y - b.y)) / start.distance,
        ),
      );
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const ratio = scale / start.scale;
      const fx = start.midX - centreX;
      const fy = start.midY - centreY;
      setZoom(
        clampZoom(
          {
            scale,
            x: midX - centreX - (fx - start.x) * ratio,
            y: midY - centreY - (fy - start.y) * ratio,
          },
          rect.width,
          rect.height,
        ),
      );
    } else if (points.length === 1 && start.distance === 0) {
      setZoom(
        clampZoom(
          {
            scale: start.scale,
            x: start.x + (event.clientX - start.midX),
            y: start.y + (event.clientY - start.midY),
          },
          rect.width,
          rect.height,
        ),
      );
    }
  };

  const onPointerEndCapture = (event: React.PointerEvent) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) {
      gesture.current = null;
      setGesturing(false);
    } else {
      gesture.current = null;
    }
  };

  const onDoubleClick = (event: React.MouseEvent) => {
    if ((event.target as HTMLElement).closest("button")) return;
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (zoom.scale > 1) {
      setZoom(NO_ZOOM);
      return;
    }
    zoomAt(
      DOUBLE_TAP_ZOOM,
      event.clientX - (rect.left + rect.width / 2),
      event.clientY - (rect.top + rect.height / 2),
    );
  };

  const [unavailable, setUnavailable] = useState(false);
  const fail = useCallback(() => {
    setUnavailable(true);
    setView("two");
  }, []);

  return (
    <div>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: pointer gestures are an enhancement; the +/− and reset buttons below are the accessible alternative */}
      <div
        ref={frameRef}
        onPointerDownCapture={onPointerDownCapture}
        onPointerMoveCapture={onPointerMoveCapture}
        onPointerUpCapture={onPointerEndCapture}
        onPointerCancelCapture={onPointerEndCapture}
        onDoubleClick={onDoubleClick}
        className="relative isolate aspect-[3/2] overflow-hidden rounded-arena-control bg-[#111e1b] sm:aspect-[2/1]"
        style={{ touchAction: zoom.scale > 1 ? "none" : "pan-y" }}
      >
        <div
          className={cn(
            "absolute inset-0 origin-center",
            !gesturing &&
              "motion-safe:transition-transform motion-safe:duration-200",
          )}
          style={
            {
              transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`,
              "--z": zoom.scale,
            } as React.CSSProperties
          }
        >
          {view === "two" ? (
            <div className="absolute inset-[8%] rounded-arena-badge border border-white/55 bg-[#326737]">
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
              sharpness={sharpness}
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
                  "press pointer-events-none absolute grid size-8 [scale:calc(1/var(--z,1))] after:pointer-events-auto after:absolute after:-inset-1.5 after:content-[''] after:[clip-path:circle(var(--hit,22px))] -translate-x-1/2 -translate-y-1/2 justify-items-center rounded-full hover:bg-black/30 focus-visible:bg-black/40 focus-visible:outline-2 focus-visible:outline-white",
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
                      "grid size-4 place-items-center rounded-full font-display text-arena-meta font-bold leading-none text-arena-night shadow-sm ring-1 ring-arena-night",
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
            className="press min-h-11 rounded-arena-control px-3 text-arena-body text-arena-text-sec aria-pressed:bg-arena-primary/10 aria-pressed:text-arena-primary disabled:opacity-40"
          >
            {t(`views.${option}`)}
          </button>
        ))}
        <fieldset className="ml-auto flex items-center gap-1">
          <legend className="sr-only">{t("zoom.label")}</legend>
          <button
            type="button"
            aria-label={t("zoom.out")}
            disabled={zoom.scale <= ZOOM_MIN}
            onClick={() => zoomAt(zoom.scale - ZOOM_STEP, 0, 0)}
            className="press grid size-11 place-items-center rounded-arena-control text-arena-text-sec hover:text-arena-text disabled:opacity-40"
          >
            <Minus size={18} aria-hidden="true" />
          </button>
          <span
            className="min-w-10 text-center text-arena-meta font-bold tabular-nums text-arena-text-sec"
            aria-live="polite"
          >
            {Math.round(zoom.scale * 100)}%
          </span>
          <button
            type="button"
            aria-label={t("zoom.in")}
            disabled={zoom.scale >= ZOOM_MAX}
            onClick={() => zoomAt(zoom.scale + ZOOM_STEP, 0, 0)}
            className="press grid size-11 place-items-center rounded-arena-control text-arena-text-sec hover:text-arena-text disabled:opacity-40"
          >
            <Plus size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t("zoom.reset")}
            disabled={zoom.scale === 1 && zoom.x === 0 && zoom.y === 0}
            onClick={() => setZoom(NO_ZOOM)}
            className="press grid size-11 place-items-center rounded-arena-control text-arena-text-sec hover:text-arena-text disabled:opacity-40"
          >
            <RotateCcw size={16} aria-hidden="true" />
          </button>
        </fieldset>
        {unavailable && (
          <output className="text-arena-body text-arena-text-sec">
            {t("fallback")}
          </output>
        )}
      </fieldset>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="w-[calc(100%-2rem)] max-w-sm rounded-arena-control"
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
