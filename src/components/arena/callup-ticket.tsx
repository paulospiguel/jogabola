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
    <div className="rounded-2xl shadow-md">
      <article className="flex min-h-36 items-stretch rounded-2xl border border-arena-border/40 bg-arena-surface text-arena-text [mask-image:radial-gradient(circle_at_68%_top,transparent_6px,black_7px),radial-gradient(circle_at_68%_bottom,transparent_6px,black_7px)] [mask-composite:intersect]">
        <div className="flex w-[68%] min-w-0 flex-col justify-center px-4 py-3 text-[15px] leading-tight wrap-anywhere">
          {teamName && (
            <p className="mb-2 flex items-center gap-1.5 text-[13px] font-medium text-arena-text-sec">
              <Shield
                size={16}
                aria-hidden
                className="shrink-0 text-arena-text"
              />
              {teamName}
            </p>
          )}
          <h1 className="mb-1 text-[22px] font-extrabold leading-tight tracking-tight text-arena-text">
            {event.title}
          </h1>
          <p className="text-arena-text-sec first-letter:uppercase">
            {date.toLocaleDateString(locale, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <strong className="my-1 text-[34px] font-extrabold leading-none tracking-tight tabular-nums text-arena-text">
            {formatTime(date)}
          </strong>
          <p className="text-arena-text-sec">{event.location}</p>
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
