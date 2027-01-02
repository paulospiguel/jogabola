"use client";

import "@/app/(mobile)/(protected)/arena/events/events.css";
import "@/app/(mobile)/(protected)/arena/events/event-detail.css";
import { MapPin, Shield } from "lucide-react";
import { useLocale } from "next-intl";
import { FixturePhoto } from "@/components/arena/fixture-photo";
import { formatArenaDate, formatArenaTime } from "@/lib/arena-date";

interface CallupTicketProps {
  event: {
    title: string;
    startDate: Date | string;
    location: string;
    coverImageUrl?: string | null;
    type?: string | null;
  };
  /** Shown to visitors; the arena detail already names the active team. */
  teamName?: string;
}

/** Match card shared by the arena and public event pages. */
export function CallupTicket({ event, teamName }: CallupTicketProps) {
  const locale = useLocale();
  const date = new Date(event.startDate);
  return (
    <article className="fixture-face fixture-stub">
      <FixturePhoto cover={event.coverImageUrl} eventType={event.type} />
      <span className="fixture-label" aria-hidden>
        {formatArenaDate(date, locale, { showTime: false })}
      </span>
      <h2>{event.title}</h2>
      <time dateTime={date.toISOString()}>
        <span className="sr-only">
          {formatArenaDate(date, locale, { style: "long" })}
        </span>
        <span aria-hidden>{formatArenaTime(date, locale)}</span>
      </time>
      {event.location && (
        <p>
          <MapPin aria-hidden />
          {event.location}
        </p>
      )}
      {teamName && (
        <p>
          <Shield aria-hidden />
          {teamName}
        </p>
      )}
    </article>
  );
}
