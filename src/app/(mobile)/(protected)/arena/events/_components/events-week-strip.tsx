"use client";

import { useLocale, useTranslations } from "next-intl";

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
    <fieldset aria-label={t("weekStrip.label")} className="callup-week">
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
            className="press"
            data-highlight={isHighlighted}
            aria-current={day.isToday ? "date" : undefined}
          >
            <span>
              {day.isToday ? t("weekStrip.todayShort") : weekdayLabel}
            </span>
            <strong>{dayNumber}</strong>
            <i aria-hidden data-event={day.hasEvents} />
          </button>
        );
      })}
    </fieldset>
  );
}
