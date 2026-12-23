"use client";

import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { getMyEventWaitlistPosition } from "@/actions/attendance.actions";
import {
  ParticipantRow,
  participantRowPosition,
} from "@/components/arena/participant-row";
import { LoadingStatus } from "@/components/ui/page-loader";

import type { Participant } from "@/hooks/use-event-attendance";
import { groupResponses } from "@/lib/arena-personal-response";

interface AthleteEventListTabProps {
  eventId: number;
  waiting: boolean;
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
  waiting,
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
  const labels = useTranslations("arenaEventDetail.callup");
  const groups = { reserves, ...groupResponses(pending) };
  const detail = useTranslations("arenaEventDetail");
  const workflow = useTranslations("callupWorkflow");
  const { data: waitlistPosition } = useQuery({
    queryKey: ["event", eventId, "my-waitlist-position", userId],
    queryFn: () => getMyEventWaitlistPosition(eventId),
    enabled: waiting,
    staleTime: 0,
  });
  const displayConfirmedCount = isRosterHidden
    ? (confirmedCount ?? confirmed.length)
    : confirmed.length;

  return (
    <div className="py-1">
      {waiting && waitlistPosition != null && (
        <output className="mb-3 block rounded-arena-control border border-arena-border bg-arena-surface px-3 py-2 text-arena-meta text-arena-text">
          {workflow("waitlistPosition", { position: waitlistPosition })}
        </output>
      )}
      {isLoading ? (
        <LoadingStatus
          label={t("loading")}
          className="flex h-32 w-full justify-center"
        />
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
            {isRosterHidden ? (
              <div className="rounded-[14px] border border-arena-border bg-arena-surface px-4 py-5 text-center text-[13px] text-arena-text-sec">
                {userId
                  ? detail("lists.unavailable")
                  : t("confirmedSummaryPrivate", {
                      count: displayConfirmedCount,
                    })}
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

          {(["reserves", "unanswered", "absent", "other"] as const).map(key => {
            const players = groups[key];
            if (!players.length) return null;
            return (
              <section className="mt-4" key={key}>
                <h3 className="mb-2 text-sm font-bold text-arena-text-sec">
                  {labels(key, { count: players.length })}
                </h3>
                {players.map((player, i) => (
                  <ParticipantRow
                    key={player.id}
                    participant={player}
                    position={participantRowPosition(i, players.length)}
                    currentUserId={userId}
                    showPayment={priceCents > 0}
                  />
                ))}
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
