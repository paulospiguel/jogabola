"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { JbBadge } from "@/components/arena/badge";
import {
  ParticipantRow,
  participantRowPosition,
} from "@/components/arena/participant-row";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { useArenaTask } from "@/hooks/use-arena-task";
import { useEventAttendance } from "@/hooks/use-event-attendance";
import { sortByTeamMemberFirst } from "@/lib/attendance-sorting";
import { useArenaTheme } from "@/providers/arena-theme";
import { filterUnanswered } from "./event-roster-utils";

interface EventRosterTabProps {
  eventId: number;
  userId: string;
  isManager: boolean;
  priceCents: number;
  t: ReturnType<typeof useTranslations<"arenaEventDetail">>;
}

export function EventRosterTab({
  eventId,
  userId,
  isManager,
  priceCents,
  t,
}: EventRosterTabProps) {
  const { enabled } = useArenaTheme();
  const common = useTranslations("common");
  const {
    confirmed,
    reserves,
    pending,
    isLoading,
    isRosterHidden,
    error,
    refetch,
  } = useEventAttendance(eventId);
  const trackRoster = useArenaTask(
    "roster",
    eventId,
    isManager && !isLoading && !isRosterHidden && !error,
  );
  const [filterActive, setUnansweredOnly] = useState(false);
  const unansweredOnly = enabled && isManager && filterActive;

  const waiting = sortByTeamMemberFirst([
    ...reserves.map(p => ({ ...p, status: ATTENDANCE_STATUS.RESERVE })),
    ...pending,
  ]);
  const unanswered = filterUnanswered(waiting);
  const visible = unansweredOnly ? unanswered : waiting;

  if (isLoading) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-arena-text-muted">
        {t("lists.loading")}
      </div>
    );
  }

  if (enabled && (error || isRosterHidden)) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-2 text-base text-arena-text"
      >
        {t("lists.unavailable")}
        <button
          type="button"
          className="press min-h-11 rounded-xl border border-arena-border px-3"
          onClick={() => void refetch()}
        >
          {common("retry")}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {enabled && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-arena-border bg-arena-surface px-3 py-2">
          <p className="text-sm font-semibold text-arena-text">
            {t("lists.total", {
              count: confirmed.length + reserves.length + pending.length,
            })}
          </p>
          {isManager && (
            <button
              type="button"
              aria-pressed={unansweredOnly}
              onClick={() => {
                if (!unansweredOnly) {
                  trackRoster("first_action");
                  trackRoster("completed");
                }
                setUnansweredOnly(current => !current);
              }}
              className="press min-h-11 rounded-lg border border-arena-border px-3 text-sm font-semibold text-arena-text-sec data-[active=true]:border-arena-warning data-[active=true]:text-arena-warning"
              data-active={unansweredOnly}
            >
              {t("lists.unanswered", { count: unanswered.length })}
            </button>
          )}
        </div>
      )}
      {!unansweredOnly && (
        <div className="flex flex-col">
          <div className="mb-1 flex items-center justify-between px-1.5">
            <span className="text-[10px] arena-pilot:text-sm font-bold uppercase tracking-widest text-arena-text-muted">
              {t("lists.main", { count: confirmed.length })}
            </span>
            <span className="text-[11px] arena-pilot:text-sm font-bold text-arena-success">
              {confirmed.length}
            </span>
          </div>
          {confirmed.length === 0 ? (
            <div className="rounded-[14px] border border-arena-border bg-arena-surface px-4 py-5 text-center text-[13px] arena-pilot:text-base text-arena-text-muted">
              {t("lists.emptyConfirmed")}
            </div>
          ) : (
            <div className="flex flex-col">
              {confirmed.map((p, i) => (
                <ParticipantRow
                  key={p.id}
                  participant={p}
                  index={i}
                  position={participantRowPosition(i, confirmed.length)}
                  currentUserId={userId}
                  isManager={isManager}
                  eventId={eventId}
                  showPayment={isManager || priceCents > 0}
                  isFreeEvent={priceCents === 0}
                  trailing={
                    <Check
                      size={15}
                      className="shrink-0 text-arena-success"
                      strokeWidth={2.5}
                    />
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}

      {visible.length > 0 && (
        <div className="flex flex-col">
          <div className="mb-1 flex items-center justify-between px-1.5">
            <span className="text-[10px] arena-pilot:text-sm font-bold uppercase tracking-widest text-arena-text-muted">
              {unansweredOnly
                ? t("lists.unanswered", { count: unanswered.length })
                : t("interactive.reservesMock", { count: visible.length })}
            </span>
            <span className="text-[11px] arena-pilot:text-sm font-bold text-arena-text-muted">
              {visible.length}
            </span>
          </div>
          <div className="flex flex-col">
            {visible.map((p, i) => (
              <ParticipantRow
                key={p.id}
                participant={p}
                position={participantRowPosition(i, visible.length)}
                currentUserId={userId}
                isManager={isManager}
                eventId={eventId}
                showPayment={isManager || priceCents > 0}
                isFreeEvent={priceCents === 0}
                dimmed
                trailing={
                  <JbBadge
                    status={
                      p.status === ATTENDANCE_STATUS.RESERVE
                        ? "reserve"
                        : p.status === ATTENDANCE_STATUS.PENDING || !enabled
                          ? "pending"
                          : "refused"
                    }
                  />
                }
              />
            ))}
          </div>
        </div>
      )}
      {enabled &&
        unansweredOnly &&
        !error &&
        !isRosterHidden &&
        unanswered.length === 0 && (
          <div className="rounded-[14px] border border-arena-border bg-arena-surface px-4 py-5 text-center text-sm text-arena-text-sec">
            {t("lists.noUnanswered")}
          </div>
        )}
    </div>
  );
}
