"use client";

import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { WeekStripDay } from "../_utils/events-view";

interface EventsWeekStripProps {
  days: WeekStripDay[];
  selectedDateKey: string | null;
  onSelectDay: (dateKey: string | null) => void;
}

function formatWeekdayShort(date: Date, locale: string): string {
  const raw = date.toLocaleDateString(locale, { weekday: "short" });
  const cleaned = raw.replace(/\.$/, "");
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1, 3);
}

export function EventsWeekStrip({
  days,
  selectedDateKey,
  onSelectDay,
}: EventsWeekStripProps) {
  const locale = useLocale();
  const t = useTranslations("arenaEvents");

  return (
    <fieldset
      aria-label={t("weekStrip.label")}
      className="grid grid-cols-7 gap-1.5 border-0 p-0"
    >
      {days.map(day => {
        const isSelected = selectedDateKey === day.dateKey;
        const isHighlighted = isSelected || (!selectedDateKey && day.isToday);
        const weekdayLabel = formatWeekdayShort(day.date, locale);
        const dayNumber = day.date.getDate();

        return (
          <button
            key={day.dateKey}
            type="button"
            aria-pressed={isSelected}
            aria-label={t("weekStrip.dayAriaLabel", {
              weekday: weekdayLabel,
              day: dayNumber,
              count: day.eventCount,
            })}
            onClick={() => onSelectDay(isSelected ? null : day.dateKey)}
            className={cn(
              "press flex min-h-[68px] flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-2 text-center transition-colors",
              isHighlighted
                ? "border-arena-primary bg-arena-primary text-arena-on-primary shadow-sm"
                : "border-arena-border/60 bg-arena-surface-el/70 text-arena-text hover:border-arena-control",
            )}
          >
            <span
              className={cn(
                "text-[11px] font-medium leading-none",
                isHighlighted
                  ? "text-arena-on-primary/90"
                  : "text-arena-text-muted",
              )}
            >
              {weekdayLabel}
            </span>
            <span className="jb-font-esports text-lg font-bold leading-tight">
              {dayNumber}
            </span>
            {day.isToday ? (
              <span
                className={cn(
                  "rounded px-1 py-px text-[10px] font-bold uppercase leading-none tracking-wide",
                  isHighlighted
                    ? "bg-arena-on-primary/15 text-arena-on-primary"
                    : "bg-arena-primary/15 text-arena-primary",
                )}
              >
                {t("weekStrip.todayShort")}
              </span>
            ) : (
              <span className="flex h-2.5 items-center justify-center">
                {day.hasEvents && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 rounded-full",
                      isHighlighted ? "bg-arena-on-primary" : "bg-arena-text",
                    )}
                  />
                )}
              </span>
            )}
          </button>
        );
      })}
    </fieldset>
  );
}
