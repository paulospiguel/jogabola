"use client";

import { useTranslations } from "next-intl";
import { useId, useSyncExternalStore } from "react";
import { APPEARANCES, type Appearance } from "@/lib/arena-theme";
import { useArenaTheme } from "@/providers/arena-theme";

const subscribe = () => () => {};

export function ArenaAppearance({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("ArenaAppearance");
  const { customizable, preference, setPreference } = useArenaTheme();
  const name = useId();
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!customizable) return null;

  if (compact) {
    return (
      <label className="press flex min-h-11 flex-wrap items-center gap-2 text-sm text-arena-text">
        {t("title")}
        <select
          className="min-h-11 rounded-lg border border-arena-border bg-arena-surface px-2 text-base"
          value={ready ? preference : "system"}
          onChange={event => setPreference(event.target.value as Appearance)}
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
    <fieldset className="min-w-0 rounded-2xl border border-arena-border bg-arena-surface p-4 text-base text-arena-text">
      <legend className="px-1 font-semibold">
        {t("title")}{" "}
        {ready && <span className="font-normal">({t(preference)})</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {APPEARANCES.map(value => (
          <label
            key={value}
            className="press flex min-h-11 flex-auto cursor-pointer items-center justify-center gap-2 rounded-xl border border-arena-border px-3 has-checked:border-arena-primary has-checked:bg-arena-primary/10 has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-arena-primary"
          >
            <input
              type="radio"
              className="size-4 accent-arena-primary"
              name={name}
              value={value}
              checked={ready && preference === value}
              onChange={() => setPreference(value)}
            />
            {t(value)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
