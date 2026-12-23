"use client";

import { List, RectangleHorizontal, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import type { Participant } from "@/hooks/use-event-attendance";
import { JbAvatar } from "./avatar";

interface CallupRosterProps {
  viewerId?: string;
  confirmed: Participant[];
  capacity: number;
  confirmedCount?: number;
  startInList?: boolean;
  closed?: boolean;
  children: ReactNode;
}

export function CallupRoster({
  confirmed,
  capacity,
  confirmedCount,
  startInList,
  closed,
  viewerId,
  children,
}: CallupRosterProps) {
  const t = useTranslations("arenaEventDetail.callup");
  const c = useTranslations("callups");
  const [view, setView] = useState(startInList ? "list" : "field");
  const count = confirmedCount ?? confirmed.length;
  const vacancies = Math.max(0, capacity - count);
  return (
    <div
      className={viewerId ? "fixture-roster" : "flex flex-col gap-2 sm:gap-4"}
    >
      <fieldset
        aria-label={t("view")}
        className={
          viewerId
            ? "fixture-switch"
            : "flex rounded-xl border border-arena-border p-0.5"
        }
      >
        {(["field", "list"] as const).map(mode => {
          const Icon = mode === "field" ? RectangleHorizontal : List;
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={view === mode}
              onClick={() => setView(mode)}
              className="press flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg text-sm font-semibold text-arena-text-sec transition-colors aria-pressed:bg-[#14532d] aria-pressed:text-white dark:aria-pressed:bg-arena-primary dark:aria-pressed:text-arena-on-primary"
            >
              {!viewerId && <Icon aria-hidden size={18} />}
              {t(mode)}
            </button>
          );
        })}
      </fieldset>
      {viewerId ? (
        <>
          <div className="fixture-total">
            <strong>{t("filled", { count, capacity })}</strong>
            {!closed && (
              <span>
                {vacancies ? t("free", { count: vacancies }) : c("full")}
              </span>
            )}
          </div>
          <div className="fixture-progress">
            <div
              style={{ width: `${Math.min(100, (count / capacity) * 100)}%` }}
            />
          </div>
        </>
      ) : (
        <div>
          <p className="mb-2 text-sm text-arena-text-sec">
            <strong className="text-arena-text">
              {t("filled", { count, capacity })}
            </strong>{" "}
            {!closed && (
              <>· {vacancies ? t("free", { count: vacancies }) : c("full")}</>
            )}
          </p>
          <div className="h-2 overflow-hidden rounded-full bg-arena-border/55">
            <div
              className="h-full rounded-full bg-[#14532d] transition-[width] dark:bg-arena-primary"
              style={{ width: `${Math.min(100, (count / capacity) * 100)}%` }}
            />
          </div>
        </div>
      )}
      <div key={view} className="motion-safe:animate-in motion-safe:fade-in">
        {view === "field" ? (
          <RosterPitch
            viewerId={viewerId}
            players={confirmed}
            count={count}
            vacancies={vacancies}
          />
        ) : (
          children
        )}
      </div>
    </div>
  );
}

// Positions illustrate occupancy only. Bound the number of markers for large groups.
function RosterPitch({
  players,
  viewerId,
  count,
  vacancies,
}: {
  players: Participant[];
  viewerId?: string;
  count: number;
  vacancies: number;
}) {
  const slots = Math.min(28, count + vacancies);
  const columns = Math.min(slots, Math.ceil(Math.sqrt(slots * 1.6)));
  const rows = Math.ceil(slots / columns);
  return (
    <div
      aria-hidden="true"
      className="fixture-field relative aspect-[1.7] sm:aspect-[1.58] overflow-hidden rounded-xl bg-[#5a9f58] bg-[repeating-linear-gradient(90deg,transparent_0_8.33%,#ffffff14_8.33%_16.66%)] shadow-inner"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 320 200"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
        fill="none"
        stroke="white"
        opacity=".55"
      >
        <rect x="12" y="12" width="296" height="176" rx="3" />
        <circle cx="160" cy="100" r="28" />
        <path d="M160 12v176M12 53h42v94H12M12 78h17v44H12M308 53h-42v94h42M308 78h-17v44h17" />
      </svg>
      <div className="absolute inset-[7%] flex justify-around">
        {Array.from({ length: columns }, (_, column) => {
          const start = Math.floor((column * slots) / columns);
          const end = Math.floor(((column + 1) * slots) / columns);
          return (
            <div
              key={start}
              className="flex flex-col items-center justify-evenly"
            >
              {Array.from({ length: end - start }, (_, i) => {
                const slot = start + i;
                const player = players[slot];
                const size = rows > 4 ? 22 : 30;
                return player ? (
                  <span
                    key={player.id}
                    title={player.name}
                    data-self={player.id === viewerId}
                    style={{ animationDelay: `${slot * 42}ms` }}
                    className="rounded-full ring-1 ring-white"
                  >
                    <JbAvatar
                      {...player}
                      verified={false}
                      size={size}
                      fallbackStyle={viewerId ? "colored" : "neutral"}
                    />
                  </span>
                ) : slot < count ? (
                  <span
                    aria-hidden
                    key={slot}
                    className="grid place-items-center rounded-full bg-[#14532d] text-white ring-1 ring-white"
                    style={{ width: size, height: size }}
                  >
                    <UserRound size={16} />
                  </span>
                ) : (
                  <span
                    key={slot}
                    aria-hidden
                    className="fixture-vacancy rounded-full border border-dashed border-white/80"
                    style={{ width: size, height: size }}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
