"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { ArenaSelect } from "@/components/arena/form-field";
import {
  matchFormats,
  opponentParameters,
  type PositionChange,
  type Scenario,
  type Style,
} from "../_simulation/match";

export const controlClass =
  "press min-h-11 w-full min-w-0 rounded-arena-control border border-arena-border bg-arena-bg px-2 text-arena-text";
const labelClass =
  "grid min-w-0 gap-1 text-arena-body font-medium text-arena-text-sec";

interface ScenarioControlsProps {
  scenario: Scenario;
  onChange: (scenario: Scenario) => void;
  onMove: (move: Omit<PositionChange, "second">) => void;
  canIntervene: boolean;
}

const profiles = {
  balanced: { level: 3, style: "balanced" },
  pressure: { level: 4, style: "highPress" },
  defensive: { level: 2, style: "lowBlock" },
} satisfies Record<string, { level: number; style: Style }>;

export function ScenarioControls({
  scenario,
  onChange,
  onMove,
  canIntervene,
}: ScenarioControlsProps) {
  const t = useTranslations("matchSimulator");
  const [profile, setProfile] = useState<keyof typeof profiles>("balanced");
  const settings = matchFormats[scenario.format];
  const [slot, setSlot] = useState(settings.players - 1);
  const [depth, setDepth] = useState(0);
  const [width, setWidth] = useState(0);
  const params = opponentParameters(scenario.level);

  function selectPlayer(number: number) {
    const lineup = [...scenario.lineup];
    const swap = lineup.indexOf(number);
    if (swap !== -1) lineup[swap] = lineup[slot];
    lineup[slot] = number;
    onChange({ ...scenario, lineup });
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <section className="grid min-w-0 grid-cols-1 gap-3 rounded-arena-control border border-arena-border bg-arena-surface p-4">
        <h2 className="font-semibold">{t("opponent")}</h2>
        <label className={labelClass}>
          {t("profile")}
          <ArenaSelect
            value={profile}
            onValueChange={next => {
              const value = next as keyof typeof profiles;
              setProfile(value);
              onChange({ ...scenario, ...profiles[value] });
            }}
            options={Object.keys(profiles).map(key => ({
              value: key,
              label: t(`profiles.${key}`),
            }))}
          />
        </label>
        <label className={labelClass}>
          {t("style")}
          <ArenaSelect
            value={scenario.style}
            onValueChange={style =>
              onChange({ ...scenario, style: style as Style })
            }
            options={(["balanced", "highPress", "lowBlock"] as const).map(
              style => ({ value: style, label: t(`styles.${style}`) }),
            )}
          />
        </label>
        <label className={labelClass}>
          {t("level", { level: scenario.level })}
          <input
            type="range"
            min="1"
            max="5"
            value={scenario.level}
            className="press h-11 w-full accent-arena-primary"
            onChange={event =>
              onChange({ ...scenario, level: Number(event.target.value) })
            }
          />
        </label>
        <p className="text-arena-body text-arena-text-sec">
          {t("parameters", params)}
        </p>
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-3 rounded-arena-control border border-arena-border bg-arena-surface p-4">
        <h2 className="font-semibold">{t("lineup")}</h2>
        <label className={labelClass}>
          {t("formation")}
          <ArenaSelect
            value={scenario.formation}
            onValueChange={formation =>
              onChange({
                ...scenario,
                formation: formation as Scenario["formation"],
              })
            }
            options={settings.formations.map(formation => ({
              value: formation,
              label: formation,
            }))}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className={labelClass}>
            {t("position")}
            <ArenaSelect
              className="gap-1 px-2"
              value={String(slot)}
              onValueChange={next => setSlot(Number(next))}
              options={scenario.lineup.map((_, index) => ({
                value: index,
                label:
                  index === 0 ? t("keeper") : t("slot", { number: index + 1 }),
              }))}
            />
          </label>
          <label className={labelClass}>
            {t("starter")}
            <ArenaSelect
              className="gap-1 px-2"
              value={String(scenario.lineup[slot])}
              onValueChange={number => selectPlayer(Number(number))}
              options={settings.squad.map(number => ({
                value: number,
                label: t("player", { number }),
              }))}
            />
          </label>
          <label className={labelClass}>
            {t("depth")}
            <input
              className={controlClass}
              type="number"
              min={-15}
              max={15}
              value={depth}
              onChange={event => setDepth(Number(event.target.value))}
            />
          </label>
          <label className={labelClass}>
            {t("width")}
            <input
              className={controlClass}
              type="number"
              min={-15}
              max={15}
              value={width}
              onChange={event => setWidth(Number(event.target.value))}
            />
          </label>
        </div>
        <button
          type="button"
          className={controlClass}
          disabled={
            !canIntervene ||
            (!depth && !width) ||
            Math.abs(depth) > 15 ||
            Math.abs(width) > 15
          }
          onClick={() => onMove({ slot, depth, width })}
        >
          {t("applyPosition")}
        </button>
      </section>
    </div>
  );
}
