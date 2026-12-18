"use client";

import { Shield } from "lucide-react";
import { useLocale } from "next-intl";
import { useState } from "react";
import { formatTime } from "@/lib/utils";

interface CallupTicketProps {
  event: {
    title: string;
    startDate: Date | string;
    location: string;
    coverImageUrl?: string | null;
  };
  teamName?: string;
}

export function CallupTicket({ event, teamName }: CallupTicketProps) {
  const locale = useLocale();
  const date = new Date(event.startDate);
  const [failed, setFailed] = useState<string>();
  const cover = event.coverImageUrl;
  return (
    <div className="rounded-xl shadow-sm">
      <article className="flex min-h-32 items-stretch rounded-xl border border-arena-border/60 bg-arena-surface text-arena-text [mask-image:radial-gradient(circle_at_68%_top,transparent_6px,black_7px),radial-gradient(circle_at_68%_bottom,transparent_6px,black_7px)] [mask-composite:intersect]">
        <div className="flex w-[68%] min-w-0 flex-col justify-center px-3 py-2 text-sm leading-tight wrap-anywhere">
          {teamName && (
            <p className="mb-1 flex items-center gap-1.5 text-xs font-medium">
              <Shield size={15} aria-hidden className="shrink-0" />
              {teamName}
            </p>
          )}
          <h1 className="mb-1 text-lg font-bold leading-tight">
            {event.title}
          </h1>
          <p className="first-letter:uppercase">
            {date.toLocaleDateString(locale, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <strong className="my-0.5 text-2xl leading-tight tabular-nums">
            {formatTime(date)}
          </strong>
          <p>{event.location}</p>
        </div>
        <div className="relative w-[32%] border-l border-dashed border-arena-border">
          {/* biome-ignore lint/performance/noImgElement: covers may use a user-provided storage URL */}
          <img
            alt=""
            src={
              cover && cover !== failed ? cover : "/images/callup-field.webp"
            }
            onError={() => {
              if (cover) setFailed(cover);
            }}
            className="absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] rounded-lg object-cover"
          />
        </div>
      </article>
    </div>
  );
}
