"use client";

import { ArrowRight, Clock, MapPin } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { JbAvatar } from "@/components/arena/avatar";
import { useEventAttendance } from "@/hooks/use-event-attendance";
import { cn } from "@/lib/utils";
import type { EventView } from "@/types/events";
import {
  parseParticipantProgress,
  toLocalDateKey,
} from "../_utils/events-view";

interface TimelineTimestampOptions {
  date: Date;
  locale: string;
  todayLabel: string;
}

function formatTimelineTimestamp({
  date,
  locale,
  todayLabel,
}: TimelineTimestampOptions): string {
  const isToday = toLocalDateKey(date) === toLocalDateKey(new Date());
  const time = `${String(date.getHours()).padStart(2, "0")}h${String(
    date.getMinutes(),
  ).padStart(2, "0")}`;

  if (isToday) {
    return `${todayLabel} · ${time}`;
  }

  const weekday = date.toLocaleDateString(locale, { weekday: "long" });
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capitalized} · ${time}`;
}

interface FeaturedTimelineCardProps {
  event: EventView;
  canManage: boolean;
}

export function FeaturedEventTimelineItem({
  event,
  canManage,
}: FeaturedTimelineCardProps) {
  const locale = useLocale();
  const t = useTranslations("arenaEvents");
  const { confirmed, pending } = useEventAttendance(event.id);

  const eventDate = new Date(event.startDate);
  const timestamp = formatTimelineTimestamp({
    date: eventDate,
    locale,
    todayLabel: t("timeline.today"),
  });

  const fallbackProgress = parseParticipantProgress(
    event.currentParticipants,
    event.maxParticipants,
  );
  const confirmedCount =
    confirmed.length > 0 ? confirmed.length : fallbackProgress.current;
  const maxParticipants = fallbackProgress.max;
  const progressPercent = maxParticipants
    ? Math.min(100, Math.round((confirmedCount / maxParticipants) * 100))
    : confirmedCount > 0
      ? 100
      : 0;
  const overflowCount = Math.max(0, confirmedCount - 3);
  const pendingCount = pending.length;

  return (
    <li className="relative pl-6">
      <span
        aria-hidden="true"
        className="absolute left-0 top-1.5 size-3 rounded-full bg-arena-primary ring-4 ring-arena-primary/20"
      />

      <p className="mb-2 text-sm font-bold text-arena-text">{timestamp}</p>

      <article className="overflow-hidden rounded-2xl border border-arena-border bg-arena-surface shadow-sm">
        <div className="bg-arena-text px-4 py-3.5 text-arena-bg dark:bg-arena-surface-el dark:text-arena-text">
          <div className="flex items-start justify-between gap-2">
            <h2 className="jb-font-esports break-words text-xl font-bold uppercase leading-tight tracking-tight">
              {event.title}
            </h2>
            {event.recurrenceGroupId && (
              <span className="shrink-0 rounded-md bg-arena-bg/15 px-2 py-0.5 text-xs font-semibold text-arena-bg dark:bg-arena-primary/15 dark:text-arena-primary">
                {t("badges.recurring")}
              </span>
            )}
          </div>
          {event.location && (
            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium opacity-85">
              <MapPin size={13} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{event.location}</span>
            </p>
          )}
        </div>

        <div className="space-y-3.5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              {confirmed.length > 0 && (
                <div className="flex shrink-0 -space-x-2">
                  {confirmed.slice(0, 3).map(player => (
                    <JbAvatar
                      key={player.id}
                      id={player.id}
                      name={player.name}
                      size={28}
                      className="ring-2 ring-arena-surface"
                    />
                  ))}
                  {overflowCount > 0 && (
                    <span className="grid size-7 place-items-center rounded-full border border-arena-border bg-arena-surface-el text-[11px] font-bold text-arena-text ring-2 ring-arena-surface">
                      +{overflowCount}
                    </span>
                  )}
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-arena-surface-el">
                  <div
                    className="h-full rounded-full bg-arena-primary transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="text-xs font-semibold text-arena-text">
                  {maxParticipants
                    ? t("timeline.confirmedOf", {
                        confirmed: confirmedCount,
                        max: maxParticipants,
                      })
                    : t("timeline.confirmedOnly", {
                        confirmed: confirmedCount,
                      })}
                </p>
              </div>
            </div>

            {pendingCount > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                <Clock size={12} strokeWidth={2.2} aria-hidden="true" />
                <span>
                  {t("timeline.pendingCount", { count: pendingCount })}
                </span>
              </span>
            )}
          </div>

          <Link
            href={`/arena/events/${event.id}`}
            className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-arena-primary px-4 text-sm font-bold text-arena-on-primary transition-opacity hover:opacity-95"
          >
            <span>
              {canManage ? t("hero.manageCallup") : t("hero.viewCallup")}
            </span>
            <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
          </Link>
        </div>
      </article>
    </li>
  );
}

interface CompactTimelineCardProps {
  event: EventView;
  showStatus?: boolean;
}

export function CompactEventTimelineItem({
  event,
  showStatus = false,
}: CompactTimelineCardProps) {
  const locale = useLocale();
  const t = useTranslations("arenaEvents");
  const eventDate = new Date(event.startDate);
  const timestamp = formatTimelineTimestamp({
    date: eventDate,
    locale,
    todayLabel: t("timeline.today"),
  });
  const progress = parseParticipantProgress(
    event.currentParticipants,
    event.maxParticipants,
  );

  return (
    <li className="relative pl-6">
      <span
        aria-hidden="true"
        className="absolute left-0 top-1.5 size-3 rounded-full border-2 border-arena-control bg-arena-bg"
      />

      <p className="mb-2 text-sm font-bold text-arena-text">{timestamp}</p>

      <Link
        href={`/arena/events/${event.id}`}
        className="press flex items-center justify-between gap-3 rounded-2xl border border-arena-border bg-arena-surface p-3.5 transition-colors hover:border-arena-primary/60"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="jb-font-esports truncate text-base font-bold uppercase tracking-tight text-arena-text">
            {event.title}
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-arena-text-sec">
            {event.recurrenceGroupId && (
              <span className="rounded-md bg-arena-surface-el px-2 py-0.5 text-[11px] font-semibold text-arena-text-sec">
                {t("badges.recurring")}
              </span>
            )}
            {showStatus && event.status === "cancelled" && (
              <span className="rounded-md bg-arena-danger/15 px-2 py-0.5 text-[11px] font-semibold text-arena-danger">
                {t("status.cancelled")}
              </span>
            )}
            {event.location && (
              <span className="inline-flex min-w-0 items-center gap-1">
                <MapPin
                  size={12}
                  className="shrink-0 text-arena-text-muted"
                  aria-hidden="true"
                />
                <span className="truncate">{event.location}</span>
              </span>
            )}
          </div>
        </div>

        <div className="w-28 shrink-0 space-y-1.5 text-right">
          <p className="text-xs font-semibold text-arena-text">
            {progress.max
              ? t("timeline.confirmedOf", {
                  confirmed: progress.current,
                  max: progress.max,
                })
              : t("timeline.confirmedOnly", {
                  confirmed: progress.current,
                })}
          </p>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-arena-surface-el">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                event.status === "cancelled"
                  ? "bg-arena-danger/60"
                  : "bg-arena-primary",
              )}
              style={{
                width: `${
                  progress.max
                    ? progress.percent
                    : progress.current > 0
                      ? 100
                      : 0
                }%`,
              }}
            />
          </div>
        </div>
      </Link>
    </li>
  );
}
