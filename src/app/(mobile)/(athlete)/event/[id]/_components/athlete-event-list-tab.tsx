"use client";

import { Check } from "lucide-react";
import type { useTranslations } from "next-intl";
import { JbBadge } from "@/components/arena/badge";
import { EventNoticeWall } from "@/components/arena/event-notice-wall";
import {
  ParticipantRow,
  participantRowPosition,
} from "@/components/arena/participant-row";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import type { Participant } from "@/hooks/use-event-attendance";
import { sortByTeamMemberFirst } from "@/lib/attendance-sorting";
import { useArenaTheme } from "@/providers/arena-theme";

interface AthleteEventListTabProps {
  eventId: number;
  userId: string;
  confirmed: Participant[];
  confirmedCount?: number;
  isRosterHidden?: boolean;
  reserves: Participant[];
  pending: Participant[];
  priceCents: number;
  isLoading: boolean;
  t: ReturnType<typeof useTranslations<"athleteEventPublic">>;
}

export function AthleteEventListTab({
  eventId,
  userId,
  confirmed,
  confirmedCount,
  isRosterHidden = false,
  reserves,
  pending,
  priceCents,
  isLoading,
  t,
}: AthleteEventListTabProps) {
  const { enabled } = useArenaTheme();
  const displayConfirmedCount = isRosterHidden
    ? (confirmedCount ?? confirmed.length)
    : confirmed.length;

  return (
    <div className="px-4 py-4 sm:px-0">
      <EventNoticeWall eventId={eventId} isManager={false} />
      {isLoading ? (
        <div className="flex h-32 items-center justify-center text-arena-text-muted text-sm">
          {t("loading")}
        </div>
      ) : (
        <>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-widest text-arena-text-muted">
              {t("confirmed")}
            </span>
            <span className="text-[11px] font-bold text-arena-success">
              {displayConfirmedCount}
            </span>
          </div>
          <div className="mb-4 flex flex-col">
            {isRosterHidden && displayConfirmedCount > 0 ? (
              <div className="rounded-[14px] border border-arena-border bg-arena-surface px-4 py-5 text-center text-[13px] text-arena-text-sec">
                {t("confirmedSummaryPrivate", { count: displayConfirmedCount })}
              </div>
            ) : displayConfirmedCount === 0 ? (
              <div className="rounded-[14px] border border-arena-border bg-arena-surface px-4 py-5 text-center text-[13px] text-arena-text-muted">
                {t("noOneConfirmed")}
              </div>
            ) : (
              confirmed.map((p, i) => (
                <ParticipantRow
                  key={p.id}
                  participant={p}
                  index={i}
                  position={participantRowPosition(i, confirmed.length)}
                  currentUserId={userId}
                  showPayment={priceCents > 0}
                  trailing={
                    <span className="text-arena-success">
                      <Check size={15} strokeWidth={2} aria-hidden="true" />
                    </span>
                  }
                />
              ))
            )}
          </div>

          {(reserves.length > 0 || pending.length > 0) && (
            <>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-widest text-arena-text-muted">
                  {t("waitingList")}
                </span>
                <span className="text-[11px] font-bold text-arena-text-muted">
                  {reserves.length + pending.length}
                </span>
              </div>
              <div className="flex flex-col">
                {sortByTeamMemberFirst([
                  ...reserves.map(p => ({
                    ...p,
                    status: ATTENDANCE_STATUS.RESERVE,
                  })),
                  ...pending.map(p => ({
                    ...p,
                    status:
                      enabled && p.status !== ATTENDANCE_STATUS.PENDING
                        ? ("refused" as const)
                        : ATTENDANCE_STATUS.PENDING,
                  })),
                ]).map((p, i, arr) => (
                  <ParticipantRow
                    key={p.id}
                    participant={p}
                    position={participantRowPosition(i, arr.length)}
                    currentUserId={userId}
                    showPayment={priceCents > 0}
                    dimmed
                    trailing={<JbBadge status={p.status} />}
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
