"use client";

import "@/app/(mobile)/(protected)/arena/events/events.css";
import "@/app/(mobile)/(protected)/arena/events/event-detail.css";
import { MapPin, Shield } from "lucide-react";
import { useLocale } from "next-intl";
import { FixturePhoto } from "@/components/arena/fixture-photo";

interface CallupTicketProps {
  event: {
    title: string;
    startDate: Date | string;
    location: string;
    coverImageUrl?: string | null;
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
      <FixturePhoto cover={event.coverImageUrl} />
      <span className="fixture-label">
        {new Intl.DateTimeFormat(locale, {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        })
          .formatToParts(date)
          .filter(part => part.type !== "literal")
          .map(part => part.value.replaceAll(".", ""))
          .join(" ")}
      </span>
      <h2>{event.title}</h2>
      <time dateTime={date.toISOString()}>
        {date.toLocaleTimeString(locale, {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })}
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
