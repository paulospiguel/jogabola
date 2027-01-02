"use client";

import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useSyncExternalStore } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppearanceChoice } from "@/hooks/use-appearance-choice";
import { APPEARANCES, type Appearance } from "@/lib/arena-theme";
import { cn } from "@/lib/utils";

const subscribe = () => () => {};

const APPEARANCE_ICONS = {
  system: Monitor,
  light: Sun,
  dark: Moon,
} as const;

interface ArenaAppearanceProps {
  compact?: boolean;
  variant?: "full" | "compact" | "icon";
}

export function ArenaAppearance({
  compact = false,
  variant,
}: ArenaAppearanceProps) {
  const t = useTranslations("ArenaAppearance");
  const { preference, effectiveTheme, customizable, choose } =
    useAppearanceChoice();
  const name = useId();
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!customizable) return null;

  const resolvedVariant = variant ?? (compact ? "compact" : "full");

  if (resolvedVariant === "icon") {
    const ActiveIcon = !ready
      ? Monitor
      : effectiveTheme === "dark"
        ? Moon
        : Sun;

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={t("title")}
            title={t("title")}
            className="press flex size-11 items-center justify-center rounded-arena-control border border-arena-border/60 bg-arena-surface/70 text-arena-text-sec transition-colors hover:border-arena-border hover:bg-arena-surface-el hover:text-arena-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arena-primary"
          >
            <ActiveIcon size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={8}
          className="w-40 border-arena-border bg-arena-bg-sec text-arena-text"
        >
          {APPEARANCES.map(value => {
            const Icon = APPEARANCE_ICONS[value];
            const isSelected = ready && preference === value;
            return (
              <DropdownMenuItem
                key={value}
                onClick={() => choose(value)}
                className={cn(
                  "press flex min-h-11 cursor-pointer items-center justify-between gap-2 text-arena-body",
                  isSelected
                    ? "font-semibold text-arena-primary"
                    : "text-arena-text-sec hover:text-arena-text",
                )}
              >
                <span className="flex items-center gap-2">
                  <Icon size={15} strokeWidth={2} aria-hidden="true" />
                  {t(value)}
                </span>
                {isSelected && (
                  <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                )}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  if (resolvedVariant === "compact") {
    return (
      <label className="press flex min-h-11 flex-wrap items-center gap-2 text-arena-body text-arena-text">
        {t("title")}
        <select
          className="min-h-11 rounded-arena-control border border-arena-border bg-arena-surface px-2 text-arena-section"
          value={ready ? preference : "system"}
          onChange={event => choose(event.target.value as Appearance)}
        >
          {APPEARANCES.map(value => (
            <option key={value} value={value}>
              {t(value)}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <fieldset className="min-w-0 rounded-arena-card border border-arena-border bg-arena-surface p-4 text-arena-section text-arena-text">
      <legend className="px-1 font-semibold">
        {t("title")}{" "}
        {ready && <span className="font-normal">({t(preference)})</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {APPEARANCES.map(value => (
          <label
            key={value}
            className="press flex min-h-11 flex-auto cursor-pointer items-center justify-center gap-2 rounded-arena-control border border-arena-border px-3 has-checked:border-arena-primary has-checked:bg-arena-primary/10 has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-arena-primary"
          >
            <input
              type="radio"
              className="size-4 accent-arena-primary"
              name={name}
              value={value}
              checked={ready && preference === value}
              onChange={() => choose(value)}
            />
            {t(value)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
