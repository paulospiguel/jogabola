"use client";

import { ArrowRight, MapPin } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { JbAvatar } from "@/components/arena/avatar";
import { formatHeroDateHeader } from "../_utils/dashboard-panorama";

export interface DashboardHeroEvent {
  id: number;
  title: string;
  location?: string | null;
  startsAt: Date;
  total: number;
}

export interface DashboardHeroAvatar {
  id: string;
  name: string;
  image?: string | null;
}

interface DashboardMatchdayHeroProps {
  event: DashboardHeroEvent;
  confirmed: number;
  pending: number;
  avatars: DashboardHeroAvatar[];
  canManage: boolean;
  onOpen: (eventId: number) => void;
}

export function DashboardMatchdayHero({
  event,
  confirmed,
  pending,
  avatars,
  canManage,
  onOpen,
}: DashboardMatchdayHeroProps) {
  const locale = useLocale();
  const t = useTranslations("arenaDashboard");
  const tEvents = useTranslations("arenaEvents");

  const capacity = event.total > 0 ? event.total : null;
  const percent = capacity
    ? Math.min(100, Math.round((confirmed / capacity) * 100))
    : confirmed > 0
      ? 100
      : 0;
  const overflowCount = Math.max(0, confirmed - 4);
  const dateHeader = formatHeroDateHeader(event.startsAt, locale);
  const hasAvatarOrPendingRow = avatars.length > 0 || pending > 0;

  return (
    <article className="relative overflow-hidden rounded-2xl border border-[#14256A] bg-[#04114A] p-3.5 text-white shadow-md">
      {/* Subtle tactical pitch lines watermark */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 180"
        fill="none"
        className="pointer-events-none absolute -top-2 -right-3 h-40 w-48 text-white/[0.08]"
      >
        <g
          transform="rotate(-24 110 90)"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <rect x="20" y="16" width="170" height="128" rx="4" />
          <line x1="105" y1="16" x2="105" y2="144" />
          <circle cx="105" cy="80" r="24" />
          <circle cx="105" cy="80" r="2.5" fill="currentColor" />
          <rect x="148" y="46" width="42" height="68" />
          <rect x="172" y="62" width="18" height="36" />
        </g>
      </svg>

      <div className="relative z-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md bg-[#C6FF00] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#04114A]">
            {t("hero.nextMatch")}
          </span>
          <span className="text-[11px] font-semibold tracking-wide text-white/80">
            {dateHeader}
          </span>
        </div>

        <h2 className="jb-font-esports mt-2 break-words text-[24px] font-extrabold uppercase leading-none tracking-tight text-white">
          {event.title}
        </h2>

        {event.location && (
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-white/75">
            <MapPin size={12} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{event.location}</span>
          </p>
        )}

        {/* Progress bar inline with confirmed counter on the right (matches mockup) */}
        <div className="mt-3 flex items-center gap-2.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#16A34A] to-[#4ADE80] transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className="shrink-0 text-[11px] font-semibold">
            {capacity ? (
              <>
                <strong className="font-bold text-white">
                  {confirmed} / {capacity}
                </strong>{" "}
                <span className="text-white/70">
                  {t("panorama.confirmedShort")}
                </span>
              </>
            ) : (
              <>
                <strong className="font-bold text-white">{confirmed}</strong>{" "}
                <span className="text-white/70">
                  {t("panorama.confirmedShort")}
                </span>
              </>
            )}
          </span>
        </div>

        {hasAvatarOrPendingRow && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center -space-x-1.5">
              {avatars.slice(0, 4).map(player => (
                <JbAvatar
                  key={player.id}
                  id={player.id}
                  name={player.name}
                  image={player.image}
                  size={26}
                  className="border-white/25 bg-[#1B2A6B] text-[10px] text-white ring-2 ring-[#04114A]"
                />
              ))}
              {overflowCount > 0 && (
                <span className="grid size-[26px] place-items-center rounded-full border border-white/25 bg-[#1B2A6B] text-[10px] font-bold text-white ring-2 ring-[#04114A]">
                  +{overflowCount}
                </span>
              )}
            </div>

            {pending > 0 && (
              <span className="inline-flex shrink-0 items-center rounded-full border border-amber-300/35 bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                {tEvents("timeline.pendingCount", { count: pending })}
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => onOpen(event.id)}
          className="press mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-4 text-[13px] font-bold text-white transition-colors hover:bg-[#16A34A]"
        >
          <span>
            {canManage ? t("panorama.openCallup") : tEvents("hero.viewCallup")}
          </span>
          <ArrowRight size={15} strokeWidth={2.3} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
