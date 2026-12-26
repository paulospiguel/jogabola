"use client";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  MapPin,
  Repeat2,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { FixturePhoto } from "@/components/arena/fixture-photo";
import { useEventAttendance } from "@/hooks/use-event-attendance";
import type { EventView } from "@/types/events";
import { matchReplies } from "../../_utils/home-view";
import { parseParticipantProgress } from "../_utils/events-view";

function stamp(date: Date, locale: string) {
  const weekday = date
    .toLocaleDateString(locale, { weekday: "short" })
    .replaceAll(".", "")
    .slice(0, 3);
  const month = date
    .toLocaleDateString(locale, { month: "short" })
    .replaceAll(".", "");
  const day = date.getDate();
  const time = date.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return { weekday, day, time, label: `${weekday} ${day} ${month} · ${time}` };
}
export function FeaturedEventTimelineItem({
  event,
  canManage,
  canSeePending,
  userId,
}: {
  event: EventView;
  canManage: boolean;
  canSeePending: boolean;
  userId: string;
}) {
  const locale = useLocale(),
    t = useTranslations("callups"),
    home = useTranslations("arenaHome"),
    roster = useTranslations("arenaEventDetail.callup");
  const type = event.type;
  const attendance = useEventAttendance(event.id, userId);
  const replies = matchReplies(attendance, userId);
  const { current, max, percent } = parseParticipantProgress(
    replies?.confirmed ?? event.currentParticipants,
    event.maxParticipants ?? 14,
  );
  const status =
    canSeePending && replies?.pending
      ? roster("unanswered", { count: replies.pending })
      : replies?.status
        ? home(replies.status)
        : null;
  return (
    <Link className="press fixture-feature" href={`/arena/events/${event.id}`}>
      <div className="fixture-face">
        <FixturePhoto cover={event.coverImageUrl} />
        <span className="fixture-label">
          {type === "training"
            ? home("training")
            : type === "game"
              ? home("game")
              : t("next")}
        </span>
        <h2>{event.title}</h2>
        <time dateTime={event.startDate.toISOString()}>
          <CalendarDays />
          {stamp(event.startDate, locale).label}
        </time>
        {event.location && (
          <p>
            <MapPin />
            {event.location}
          </p>
        )}
      </div>
      <div className="fixture-foot">
        <div className="fixture-status">
          <strong>
            {max
              ? roster("filled", { count: current, capacity: max })
              : home("confirmed", { count: current })}
          </strong>
          {status && (
            <span
              data-wait={
                !!(canSeePending && replies?.pending) ||
                replies?.status === "pending"
              }
            >
              {status}
            </span>
          )}
        </div>
        {max && (
          <div className="fixture-progress">
            <div style={{ width: `${percent}%` }} />
          </div>
        )}
        <span className="fixture-primary">
          {canManage
            ? t("manage")
            : replies?.status === "pending"
              ? home("answer")
              : t("view")}
          <ArrowRight size={19} />
        </span>
      </div>
    </Link>
  );
}
export function CompactEventTimelineItem({
  event,
  index,
}: {
  event: EventView;
  index: number;
}) {
  const locale = useLocale(),
    t = useTranslations("arenaEventDetail"),
    r = useTranslations("arenaEventDetail.callup");
  const { weekday, day, time } = stamp(event.startDate, locale);
  const capacity = Number(event.maxParticipants) || 14,
    count = Number(event.currentParticipants);
  return (
    <Link
      className="press fixture-row"
      style={{ animationDelay: `${Math.min(index, 7) * 55}ms` }}
      href={`/arena/events/${event.id}`}
    >
      <time dateTime={event.startDate.toISOString()}>
        <span className="sr-only">
          {event.startDate.toLocaleDateString(locale, { dateStyle: "full" })}
        </span>
        <span aria-hidden>
          {weekday}
          <strong>{day}</strong>
        </span>
      </time>
      <div>
        <h3>
          {event.title} {event.recurrenceGroupId && <Repeat2 size={16} />}
        </h3>
        <span>
          {time}
          {event.location && ` · ${event.location}`}
        </span>
      </div>
      {event.status === "cancelled" ? (
        <small className="text-arena-danger">{t("actions.cancelled")}</small>
      ) : (
        <small>
          <UsersRound size={16} />
          <span aria-hidden>
            {count} / {capacity}
          </span>
          <span className="sr-only">{r("filled", { count, capacity })}</span>
        </small>
      )}
      <ChevronRight size={18} />
    </Link>
  );
}
