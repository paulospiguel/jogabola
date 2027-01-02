"use client";

import { MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { Slider as SliderPrimitive } from "radix-ui";
import {
  TEAM_DISCOVERY_MAX_RADIUS_KM,
  TEAM_DISCOVERY_MIN_RADIUS_KM,
} from "@/db/schema/team-discovery-settings";
import { cn } from "@/lib/utils";

interface RadiusSliderProps {
  id: string;
  label: string;
  description: string;
  value: number;
  presets: readonly number[];
  onChange: (km: number) => void;
  disabled?: boolean;
}

export function RadiusSlider({
  id,
  label,
  description,
  value,
  presets,
  onChange,
  disabled = false,
}: RadiusSliderProps) {
  const t = useTranslations("teamSettings.radius");

  return (
    <div className="rounded-arena-control border border-arena-border/80 bg-arena-bg-sec/60 p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <label
            htmlFor={id}
            className="block text-arena-body font-semibold text-arena-text"
          >
            {label}
          </label>
          <p className="mt-0.5 text-arena-meta text-arena-text-muted">
            {description}
          </p>
        </div>
        <div className="inline-flex shrink-0 items-center gap-1 rounded-arena-control border border-arena-primary/30 bg-arena-primary/10 px-2.5 py-1 text-arena-meta font-extrabold tabular-nums text-arena-primary">
          <MapPin size={12} strokeWidth={2.3} aria-hidden="true" />
          <span>{t("kmValue", { km: value })}</span>
        </div>
      </div>

      <div className="mt-4 px-1">
        <SliderPrimitive.Root
          id={id}
          min={TEAM_DISCOVERY_MIN_RADIUS_KM}
          max={TEAM_DISCOVERY_MAX_RADIUS_KM}
          step={1}
          value={[value]}
          disabled={disabled}
          onValueChange={vals => {
            const next = vals[0];
            if (typeof next === "number") onChange(next);
          }}
          aria-label={label}
          className={cn(
            "relative flex h-6 w-full touch-none select-none items-center",
            disabled && "cursor-not-allowed opacity-50",
          )}
        >
          <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-arena-border">
            <SliderPrimitive.Range className="absolute h-full bg-arena-primary" />
          </SliderPrimitive.Track>
          <SliderPrimitive.Thumb className="block size-5 rounded-full border-2 border-arena-primary bg-arena-bg shadow-md transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arena-primary/50" />
        </SliderPrimitive.Root>

        <div className="mt-1.5 flex items-center justify-between text-arena-label font-medium tabular-nums text-arena-text-muted">
          <span>{t("kmValue", { km: TEAM_DISCOVERY_MIN_RADIUS_KM })}</span>
          <span>{t("kmValue", { km: TEAM_DISCOVERY_MAX_RADIUS_KM })}</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {presets.map(preset => {
          const active = value === preset;
          return (
            <button
              key={preset}
              type="button"
              disabled={disabled}
              onClick={() => onChange(preset)}
              className={cn(
                "press min-h-11 min-w-11 rounded-arena-control border px-2.5 py-1 text-arena-label font-bold tabular-nums transition-colors",
                active
                  ? "border-arena-primary/40 bg-arena-primary/15 text-arena-primary"
                  : "border-arena-border bg-arena-surface text-arena-text-sec hover:border-arena-border/80 hover:text-arena-text",
                disabled && "cursor-not-allowed opacity-50",
              )}
            >
              {t("kmValue", { km: preset })}
            </button>
          );
        })}
      </div>
    </div>
  );
}
