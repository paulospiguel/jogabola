"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { OptionPicker } from "@/components/arena/option-picker";
import type {
  Frame,
  MatchFormatSettings,
  Substitution,
} from "../_simulation/match";
import { controlClass } from "./scenario-controls";

interface SubstitutionsProps {
  frame: Frame;
  settings: MatchFormatSettings;
  canIntervene: boolean;
  scheduled: Substitution[];
  onAdd: (sub: Substitution) => void;
  onRemove: (sub: Substitution) => void;
}

export function Substitutions({
  frame,
  settings,
  canIntervene,
  scheduled,
  onAdd,
  onRemove,
}: SubstitutionsProps) {
  const t = useTranslations("matchSimulator");
  const matchDuration = settings.duration;
  const [out, setOut] = useState<number>(settings.players);
  const [incoming, setIncoming] = useState(settings.players + 1);
  const [minute, setMinute] = useState(matchDuration / 90);
  const onPitch = frame.players
    .filter(player => player.side === 0)
    .map(player => player.number);
  const bench = settings.squad.filter(number => !onPitch.includes(number));
  const selectedOut = onPitch.includes(out) ? out : (onPitch.at(-1) ?? 1);
  const selectedIn = bench.includes(incoming) ? incoming : bench[0];
  const second = minute * 60;

  return (
    <section className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-arena-border bg-arena-surface p-4">
      <h2 className="font-semibold">{t("substitutions")}</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <label
          className="grid min-w-0 grid-cols-1 gap-1 text-sm text-arena-text-sec"
          htmlFor="sim-sub-out"
        >
          {t("out")}
          <OptionPicker
            id="sim-sub-out"
            title={t("out")}
            value={String(selectedOut)}
            onValueChange={next => setOut(Number(next))}
            options={onPitch.map(number => ({
              value: String(number),
              label: t("player", { number }),
            }))}
          />
        </label>
        <label
          className="grid min-w-0 grid-cols-1 gap-1 text-sm text-arena-text-sec"
          htmlFor="sim-sub-in"
        >
          {t("in")}
          <OptionPicker
            id="sim-sub-in"
            title={t("in")}
            value={String(selectedIn)}
            onValueChange={next => setIncoming(Number(next))}
            options={bench.map(number => ({
              value: String(number),
              label: t("player", { number }),
            }))}
          />
        </label>
        <label className="grid min-w-0 grid-cols-1 gap-1 text-sm text-arena-text-sec">
          {t("minute")}
          <input
            className={controlClass}
            type="number"
            min={1}
            max={matchDuration / 60 - 1}
            value={minute}
            onChange={event => setMinute(Number(event.target.value))}
          />
        </label>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2 sm:flex-nowrap">
        <button
          type="button"
          className={controlClass}
          disabled={!canIntervene}
          onClick={() =>
            onAdd({ out: selectedOut, in: selectedIn, second: frame.second })
          }
        >
          {t("subNow")}
        </button>
        <button
          type="button"
          className={controlClass}
          disabled={
            !canIntervene ||
            second <= frame.second ||
            second >= matchDuration ||
            !Number.isInteger(minute)
          }
          onClick={() => onAdd({ out: selectedOut, in: selectedIn, second })}
        >
          {t("schedule")}
        </button>
      </div>
      {scheduled.length > 0 && (
        <ul className="grid min-w-0 grid-cols-1 gap-1">
          {scheduled.map(sub => (
            <li
              key={`${sub.second}-${sub.out}`}
              className="flex items-center justify-between gap-2 text-sm text-arena-text-sec"
            >
              {t("subEvent", {
                minute: Math.floor(sub.second / 60),
                in: sub.in,
                out: sub.out,
              })}
              <button
                className="press min-h-11 px-2 text-arena-text disabled:opacity-40"
                type="button"
                disabled={!canIntervene}
                onClick={() => onRemove(sub)}
              >
                {t("remove")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
