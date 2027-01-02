"use client";

import { ChevronLeft, ChevronRight, Coins, MapPin, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { JbAvatar } from "@/components/arena/avatar";
import { TacticalPitch } from "@/components/arena/tactical-pitch";
import { cn } from "@/lib/utils";

interface AgendaEvent {
  id: number;
  title: string;
  date: Date;
  location: string;
  capacity: number;
}

interface WeeklyAgendaProps {
  events: AgendaEvent[];
  confirmed: number;
  avatars: { name: string; image?: string | null; id?: number | string }[];
  pending: number;
  payments?: number;
  canManage: boolean;
  now: Date;
  activeIndex: number;
  onSelect: (index: number) => void;
  onOpen: (id: number) => void;
  onPayments?: () => void;
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const marker = "absolute -left-[7px] top-1 size-3.5 rounded-full";
const pendingRow =
  "press flex min-h-11 w-full items-center gap-3 rounded-arena-control border border-slate-300 px-3 text-left font-semibold dark:border-slate-500";

export function WeeklyAgenda({
  events,
  confirmed,
  avatars,
  pending,
  payments = 0,
  canManage,
  now,
  activeIndex,
  onSelect,
  onOpen,
  onPayments,
}: WeeklyAgendaProps) {
  const t = useTranslations("weeklyAgenda");
  const hero = useTranslations("arenaEvents.hero");
  const locale = useLocale();
  const active = events[activeIndex];
  if (!active) return null;
  const monday = new Date(active.date);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    return date;
  });
  const upcoming = events[activeIndex + 1];
  function when(date: Date) {
    const day = sameDay(date, now)
      ? t("today")
      : date.toLocaleDateString(
          locale,
          days.some(d => sameDay(d, date))
            ? { weekday: "long" }
            : { day: "numeric", month: "short" },
        );
    const time = date.toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    return (
      day[0].toLocaleUpperCase(locale) +
      day.slice(1) +
      " · " +
      (locale.startsWith("pt") ? time.replace(":", "h") : time)
    );
  }
  const slots = Math.min(32, active.capacity);
  const showPayments = payments > 0 && !!onPayments;
  return (
    <section className="@container min-w-0 font-sans text-[#04114a] dark:text-white">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-arena-display font-bold uppercase leading-tight">
          {days.some(d => sameDay(d, now))
            ? t("week")
            : monday.toLocaleDateString(locale, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
        </h2>
        {events.length > 1 && (
          <div className="flex">
            <button
              type="button"
              className="press grid size-11 place-items-center"
              aria-label={hero("prevEvent")}
              onClick={() =>
                onSelect((activeIndex + events.length - 1) % events.length)
              }
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="press grid size-11 place-items-center"
              aria-label={hero("nextEvent")}
              onClick={() => onSelect((activeIndex + 1) % events.length)}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>
      <div className="mt-2 mb-4 grid grid-cols-7 gap-1.5">
        {days.map(date => {
          const index = events.findIndex(e => sameDay(e.date, date));
          const selected = sameDay(date, active.date);
          return (
            <button
              type="button"
              key={date.getDate()}
              disabled={index < 0}
              aria-pressed={selected}
              aria-label={date.toLocaleDateString(locale, {
                dateStyle: "full",
              })}
              onClick={() => onSelect(index)}
              className={cn(
                "press flex min-h-14 flex-col items-center justify-center rounded-arena-control border font-display font-semibold leading-tight",
                selected
                  ? "border-transparent bg-arena-primary text-arena-on-primary"
                  : index >= 0
                    ? "border-arena-primary"
                    : "border-slate-300 dark:border-slate-500",
              )}
            >
              <span className="capitalize">
                {date
                  .toLocaleDateString(locale, { weekday: "short" })
                  .replace(".", "")}
              </span>
              <strong className="text-arena-section">{date.getDate()}</strong>
            </button>
          );
        })}
      </div>
      <div className="ml-2">
        <div
          className={cn(
            "relative border-l pl-5",
            upcoming ? "border-current pb-3" : "border-transparent",
          )}
        >
          <span className={cn(marker, "bg-arena-primary")} />
          <div className="grid gap-2 @2xl:grid-cols-2 @2xl:items-center @2xl:gap-6">
            <div>
              <div aria-live="polite">
                <time
                  className="font-bold"
                  dateTime={active.date.toISOString()}
                >
                  {when(active.date)}
                </time>
                <h3 className="wrap-anywhere font-display text-arena-heading font-bold uppercase leading-tight">
                  {active.title}
                </h3>
              </div>
              {active.location && (
                <p className="flex items-center gap-1.5 wrap-anywhere font-semibold">
                  <MapPin size={17} className="shrink-0" />
                  {active.location}
                </p>
              )}
              <div aria-hidden="true" className="mx-auto mt-2 max-w-[264px]">
                <TacticalPitch />
              </div>
            </div>
            <div>
              {avatars.length > 0 && (
                <div className="mb-1 flex items-center gap-1.5">
                  {avatars.slice(0, 3).map(person => (
                    <JbAvatar
                      key={person.id ?? person.name}
                      {...person}
                      size={36}
                    />
                  ))}
                  {confirmed > 3 && (
                    <span className="grid size-9 place-items-center rounded-full bg-slate-200 text-arena-body font-bold text-[#04114a]">
                      +{confirmed - 3}
                    </span>
                  )}
                </div>
              )}
              <p className="font-display text-arena-section font-bold uppercase leading-tight">
                <span className="text-arena-heading">
                  {confirmed}/{active.capacity}
                </span>{" "}
                {t("confirmed")}
              </p>
              <div aria-hidden="true" className="mt-1 mb-3 flex gap-0.5">
                {Array.from({ length: slots }, (_, i) => i + 1).map(slot => (
                  <span
                    key={slot}
                    className={cn(
                      "h-4 flex-1 rounded-arena-badge",
                      slot <= Math.floor((confirmed * slots) / active.capacity)
                        ? "bg-[#16a34a] dark:bg-[#c6ff00]"
                        : "bg-slate-200 dark:bg-slate-600",
                    )}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => onOpen(active.id)}
                className="press flex min-h-12 w-full items-center justify-center rounded-arena-control bg-arena-primary px-3 font-display text-arena-section font-bold text-arena-on-primary"
              >
                <span className="flex-1">
                  {t(canManage ? "manage" : "view")}
                </span>
                <ChevronRight size={19} />
              </button>
            </div>
          </div>
        </div>
        {upcoming && (
          <button
            type="button"
            onClick={() => onSelect(activeIndex + 1)}
            className="press relative block w-full pl-5 text-left"
          >
            <span
              className={cn(
                marker,
                "border-2 border-current before:absolute before:-top-1.5 before:left-1 before:h-1 before:border-l before:border-current",
              )}
            />
            <time className="font-bold" dateTime={upcoming.date.toISOString()}>
              {when(upcoming.date)}
            </time>
            <span className="block wrap-anywhere font-display text-arena-heading font-bold uppercase leading-tight">
              {upcoming.title}
            </span>
          </button>
        )}
      </div>
      {(pending > 0 || showPayments) && (
        <div className="mt-3 space-y-1.5 border-t border-slate-300 pt-1 dark:border-slate-500">
          <h3 className="font-display text-arena-heading font-bold uppercase">
            {t("pending")}
          </h3>
          {pending > 0 && (
            <button
              type="button"
              className={pendingRow}
              onClick={() => onOpen(active.id)}
            >
              <Users size={20} />
              {t("waiting", { count: pending })}
              <ChevronRight className="ml-auto" size={18} />
            </button>
          )}
          {showPayments && (
            <button type="button" className={pendingRow} onClick={onPayments}>
              <Coins size={20} />
              {t("payments", { count: payments })}
              <ChevronRight className="ml-auto" size={18} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
