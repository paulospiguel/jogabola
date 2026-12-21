"use client";

import { Bell, Check, Clock, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { CallupRoster } from "@/components/arena/callup-roster";
import {
  ParticipantRow,
  participantRowPosition,
} from "@/components/arena/participant-row";
import { Loader } from "@/components/ui/loader";
import { LoadingStatus } from "@/components/ui/page-loader";
import { useArenaTask } from "@/hooks/use-arena-task";
import { useEventAttendance } from "@/hooks/use-event-attendance";
import { groupResponses } from "@/lib/arena-personal-response";

interface EventRosterTabProps {
  eventId: number;
  userId: string;
  isManager: boolean;
  canRemind: boolean;
  eventTitle: string;
  eventSlug?: string | null;
  capacity: number;
  priceCents: number;
}

export function EventRosterTab({
  eventId,
  userId,
  isManager,
  canRemind,
  eventTitle,
  eventSlug,
  capacity,
  priceCents,
}: EventRosterTabProps) {
  const t = useTranslations("arenaEventDetail");
  const common = useTranslations("common");
  const {
    confirmed,
    reserves,
    pending,
    isLoading,
    isFetching,
    isRosterHidden,
    error,
    refetch,
  } = useEventAttendance(eventId);
  const managing = isManager || canRemind;
  const track = useArenaTask(
    "roster",
    eventId,
    managing && !isLoading && !isRosterHidden && !error,
  );
  const groups = { confirmed, ...groupResponses(pending), reserves };
  type Filter = keyof typeof groups;
  const [selected, setSelected] = useState<Filter>();
  const [review, setReview] = useState(false);
  const filters = (Object.keys(groups) as Filter[]).filter(
    key =>
      groups[key].length ||
      key === "confirmed" ||
      key === "unanswered" ||
      key === "absent",
  );
  const active =
    selected && filters.includes(selected)
      ? selected
      : managing && groups.unanswered.length
        ? "unanswered"
        : "confirmed";
  const players = groups[active];
  if (isLoading)
    return (
      <LoadingStatus
        label={t("lists.loading")}
        className="flex w-full justify-center p-6"
      />
    );
  if (error || isRosterHidden)
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-2 text-arena-text"
      >
        {t("lists.unavailable")}
        <button
          type="button"
          className="press inline-flex min-h-11 items-center gap-2 rounded-xl border border-arena-border px-3"
          disabled={isFetching}
          aria-busy={isFetching}
          onClick={() => void refetch()}
        >
          {isFetching && <Loader />}
          {common("retry")}
        </button>
      </div>
    );
  return (
    <CallupRoster
      confirmed={confirmed}
      capacity={capacity}
      startInList={managing}
    >
      <fieldset
        aria-label={t("callup.roster")}
        className="mb-3 flex gap-0.5 rounded-xl bg-arena-surface-el p-1"
      >
        {filters.map(key => (
          <button
            type="button"
            key={key}
            aria-pressed={key === active}
            onClick={() => {
              if (key === "unanswered") {
                track("first_action");
                track("completed");
              }
              setSelected(key);
            }}
            className="press min-h-10 flex-1 rounded-lg px-1 text-[13px] font-medium text-arena-text-sec transition-colors sm:px-2 sm:text-sm aria-pressed:bg-[#f1f5bd] aria-pressed:font-bold aria-pressed:text-[#14532d] aria-pressed:shadow-xs dark:aria-pressed:bg-arena-primary/15 dark:aria-pressed:text-arena-text"
          >
            {t(`callup.${key}`, { count: groups[key].length })}
          </button>
        ))}
      </fieldset>
      {!players.length && (
        <div className="rounded-xl border border-arena-border p-4 text-center text-arena-text-sec">
          <Users aria-hidden className="mx-auto mb-2" />
          <p>
            {active === "unanswered"
              ? t("lists.noUnanswered")
              : active === "confirmed"
                ? t("lists.emptyConfirmed")
                : t("callup.absent", { count: 0 })}
          </p>
          {filters
            .filter(key => groups[key].length)
            .slice(0, 1)
            .map(key => (
              <button
                key={key}
                type="button"
                className="press min-h-11 text-arena-primary"
                onClick={() => setSelected(key)}
              >
                {t(`callup.${key}`, { count: groups[key].length })}
              </button>
            ))}
        </div>
      )}
      {players.map((player, i) => (
        <ParticipantRow
          key={player.id}
          participant={player}
          position={participantRowPosition(i, players.length)}
          currentUserId={userId}
          isManager={isManager}
          eventId={eventId}
          showPayment={priceCents > 0}
          trailing={
            active === "confirmed" ? (
              <Check aria-hidden size={16} className="text-arena-success" />
            ) : active === "unanswered" ? (
              <Clock aria-hidden size={16} className="text-arena-text-sec" />
            ) : undefined
          }
        />
      ))}
      {canRemind && active === "unanswered" && players.length > 0 && (
        <>
          <button
            type="button"
            className="press mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#14532d] font-semibold text-white dark:bg-arena-primary dark:text-arena-on-primary"
            onClick={() => setReview(true)}
          >
            <Bell size={17} aria-hidden />
            {t("callup.review")}
          </button>
          {review && (
            <Reminder
              title={eventTitle}
              path={`/event/${eventSlug || eventId}`}
              names={players.map(p => p.name)}
              onClose={() => setReview(false)}
            />
          )}
        </>
      )}
    </CallupRoster>
  );
}

function Reminder({
  title,
  path,
  names,
  onClose,
}: {
  title: string;
  path: string;
  names: string[];
  onClose: () => void;
}) {
  const t = useTranslations("arenaEventDetail.callup");
  const [result, setResult] = useState<"copied" | "copyError">();
  const message =
    t("reminder", { title }) +
    "\n" +
    new URL(path, window.location.origin).href;
  return (
    <BottomSheet title={t("review")} onClose={onClose}>
      <p className="mb-4 text-sm text-arena-text-sec">
        {t("unanswered", { count: names.length })} · {names.join(", ")}
      </p>
      <p className="select-text whitespace-pre-wrap wrap-anywhere rounded-xl border border-arena-border p-4 text-arena-text">
        {message}
      </p>
      <button
        type="button"
        className="press mt-4 min-h-11 w-full rounded-lg bg-arena-primary font-semibold text-arena-on-primary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(message);
            setResult("copied");
          } catch {
            setResult("copyError");
          }
        }}
      >
        {t("copy")}
      </button>
      <output className="block text-center text-arena-text">
        {result && t(result)}
      </output>
    </BottomSheet>
  );
}
