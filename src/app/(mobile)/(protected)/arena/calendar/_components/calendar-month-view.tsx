import { addDays, format, isSameMonth, isToday, startOfWeek } from "date-fns";
import type { Locale } from "date-fns/locale";
import { ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { FixturePhoto } from "@/components/arena/fixture-photo";
import type { SessionRow } from "../_types/calendar-events";
import {
  getMonthGrid,
  inferType,
  toDate,
} from "../_utils/calendar-event-utils";

interface CalendarMonthViewProps {
  dfLocale: Locale;
  eventCountLabel: string;
  events: SessionRow[];
  eventsByDate: Record<string, SessionRow[]>;
  getStatusLabel: (status: SessionRow["status"]) => string | undefined;
  isPending: boolean;
  monthStart: Date;
  totalEvents: number;
}

export function CalendarMonthView({
  dfLocale,
  events,
  eventsByDate,
  getStatusLabel,
  isPending,
  monthStart,
}: CalendarMonthViewProps) {
  const c = useTranslations("callups"),
    home = useTranslations("arenaHome"),
    t = useTranslations("arenaCalendar");
  const [day, setDay] = useState<string>();
  const options = { locale: dfLocale };
  const label = (d: Date, pattern: string) =>
    format(d, pattern, options).replaceAll(".", "");
  const next = events.find(
    e => e.status !== "cancelled" && toDate(e.startsAt) >= new Date(),
  );
  const others = events.filter(e => e !== next);
  const matches = day
    ? (eventsByDate[day] ?? [])
    : next
      ? [next, ...others]
      : others;
  const week = startOfWeek(monthStart, { weekStartsOn: 1 });
  return (
    <div className="fixture-calendar" aria-busy={isPending}>
      <div>
        <div className="fixture-grid">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={format(addDays(week, i), "E")}>
              {label(addDays(week, i), "EEE")}
            </span>
          ))}
          {getMonthGrid(monthStart).map(d => {
            const key = format(d, "yyyy-MM-dd"),
              list = eventsByDate[key] ?? [],
              cancelled = list.some(e => e.status === "cancelled"),
              active = list.some(e => e.status !== "cancelled");
            const content = (
              <>
                {d.getDate()}
                <span>
                  {active && <i className="fixture-dot" />}
                  {cancelled && <X aria-hidden size={12} />}
                </span>
              </>
            );
            return list.length ? (
              <button
                key={key}
                type="button"
                className="press"
                aria-label={`${label(d, "PPPP")} · ${t("nav.eventCount", { count: list.length })}${cancelled ? ` · ${t("status.cancelled")}` : ""}`}
                aria-pressed={day === key}
                aria-current={isToday(d) ? "date" : undefined}
                onClick={() => setDay(key === day ? undefined : key)}
              >
                {content}
              </button>
            ) : (
              <div
                key={key}
                data-month={isSameMonth(d, monthStart)}
                aria-current={isToday(d) ? "date" : undefined}
              >
                {content}
              </div>
            );
          })}
        </div>
        <div className="fixture-legend">
          <i className="fixture-dot" />
          {c("withEvent")}
          <X size={14} />
          {t("status.cancelled")}
          <strong>
            {t("today")} · {label(new Date(), "d MMM")}
          </strong>
        </div>
      </div>
      <section>
        {matches.map(e => (
          <div key={e.id}>
            {e === next && (
              <h2 className="fixture-label">
                {inferType(e.title, e.eventType) === "training"
                  ? home("training")
                  : inferType(e.title, e.eventType) === "game"
                    ? home("game")
                    : c("next")}
              </h2>
            )}
            <Link
              href={`/arena/events/${e.id}`}
              className="press fixture-match"
            >
              {e === next && (
                <div>
                  <FixturePhoto
                    cover={e.coverImageUrl}
                    eventType={e.eventType}
                  />
                </div>
              )}
              <div>
                <h3>{e.title}</h3>
                <time>{label(toDate(e.startsAt), "EEE d MMM · HH:mm")}</time>
                {e.location && <p>{e.location}</p>}
                {getStatusLabel(e.status) && (
                  <strong
                    className={
                      e.status === "cancelled"
                        ? "text-arena-danger"
                        : "text-arena-primary"
                    }
                  >
                    {getStatusLabel(e.status)}
                  </strong>
                )}
              </div>
              <ChevronRight size={19} />
            </Link>
          </div>
        ))}
      </section>
    </div>
  );
}
