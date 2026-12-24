"use client";

import { Bell, Check, Clock, UserPlus, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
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
import { EventInvitePlayers } from "./event-invite-players";
import { EventReminder } from "./event-reminder";

interface EventRosterTabProps {
  eventId: number;
  userId: string;
  isManager: boolean;
  canRemind: boolean;
  canInvite: boolean;
  capacity: number;
  closed: boolean;
  cancelled: boolean;
  priceCents: number;
}

export function EventRosterTab({
  eventId,
  userId,
  isManager,
  canRemind,
  canInvite,
  capacity,
  closed,
  cancelled,
  priceCents,
}: EventRosterTabProps) {
  const t = useTranslations("arenaEventDetail");
  const c = useTranslations("callups");
  const workflow = useTranslations("callupWorkflow");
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
    management,
  } = useEventAttendance(eventId, userId);
  const canEdit = isManager && !closed && !!management?.canManage;
  const canReview = canRemind && !closed && !!management?.reminder;
  const limit = management?.capacity ?? capacity;
  const managing = isManager || canRemind;
  const track = useArenaTask(
    "roster",
    eventId,
    managing && !closed && !isLoading && !isRosterHidden && !error,
    true,
  );
  const groups = { confirmed, ...groupResponses(pending), reserves };
  type Filter = keyof typeof groups;
  const [selected, setSelected] = useState<Filter>();
  const [review, setReview] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [invited, setInvited] = useState<number>();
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
  const reminder = review ? (
    <EventReminder
      eventId={eventId}
      slug={management?.reminder?.slug ?? null}
      onClose={() => setReview(false)}
    />
  ) : null;
  if (error || isRosterHidden)
    return (
      <>
        {reminder}
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 text-arena-text"
        >
          {t("lists.unavailable")}
          <button
            type="button"
            className="press inline-flex min-h-11 items-center gap-2 rounded-arena-control border border-arena-border px-3"
            disabled={isFetching}
            aria-busy={isFetching}
            onClick={() => void refetch()}
          >
            {isFetching && <Loader />}
            {common("retry")}
          </button>
        </div>
      </>
    );
  return (
    <>
      {reminder}
      {inviting && (
        <EventInvitePlayers
          eventId={eventId}
          onClose={() => setInviting(false)}
          onComplete={count => {
            setInviting(false);
            setInvited(count);
            setSelected("unanswered");
          }}
        />
      )}
      <CallupRoster
        viewerId={userId}
        confirmed={confirmed}
        capacity={limit}
        closed={closed}
        startInList={managing}
      >
        {canInvite && !closed && (
          <button
            type="button"
            className="press fixture-primary mb-3"
            onClick={() => {
              setInvited(undefined);
              setInviting(true);
            }}
          >
            <UserPlus size={17} aria-hidden />
            {workflow("inviteRoster")}
          </button>
        )}
        {invited !== undefined && (
          <output className="mb-3 block text-arena-text-sec">
            {workflow("inviteSent", { count: invited })}
          </output>
        )}
        <fieldset aria-label={t("callup.roster")} className="fixture-filters">
          {filters.map(key => (
            <button
              type="button"
              key={key}
              data-filter={key}
              aria-pressed={key === active}
              onClick={event => {
                const controls = event.currentTarget.parentElement;
                if (key === "unanswered") track("first_action");
                setSelected(key);
                requestAnimationFrame(() => {
                  if (!controls?.isConnected) return;
                  const bottom = controls.getBoundingClientRect().bottom;
                  // Leave space for the first two names above the mobile navigation.
                  if (
                    bottom + Math.min(groups[key].length || 1, 2) * 48 >
                    window.innerHeight - 84
                  ) {
                    controls.scrollIntoView({
                      block: "start",
                      behavior: "instant",
                    });
                  }
                  if (key === "unanswered")
                    track(
                      controls.querySelector(
                        '[data-filter="unanswered"][aria-pressed="true"]',
                      )
                        ? "completed"
                        : "error",
                    );
                });
              }}
              className="press"
            >
              <strong>
                {key === active && (
                  <Check size={15} strokeWidth={3} aria-hidden />
                )}
                {groups[key].length}
              </strong>
              {c(key)}
            </button>
          ))}
        </fieldset>
        {!players.length && (
          <div className="rounded-arena-control border border-arena-border p-4 text-center text-arena-text-sec">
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
        {canReview && active === "unanswered" && players.length > 0 && (
          <button
            type="button"
            className="press mb-3 fixture-primary"
            onClick={() => {
              setSelected("unanswered");
              setReview(true);
            }}
          >
            <Bell size={17} aria-hidden />
            {workflow("remind")}
          </button>
        )}
        {players.map((player, i) => (
          <ParticipantRow
            key={player.id}
            participant={player}
            position={participantRowPosition(i, players.length)}
            currentUserId={userId}
            isManager={canEdit}
            canReceiveCash={Boolean(
              management?.canManagePayments && !cancelled,
            )}
            currency={management?.currency}
            full={confirmed.length >= limit}
            fine={
              management?.canManagePayments &&
              management.fineCents > 0 &&
              management.priceCents &&
              management.priceCents > 0
                ? {
                    amountCents: management.fineCents,
                    currency: management.currency,
                  }
                : undefined
            }
            eventId={eventId}
            showPayment={priceCents > 0 && active === "confirmed"}
            trailing={
              active === "confirmed" ? (
                <Check aria-hidden size={16} className="text-arena-success" />
              ) : active === "unanswered" ? (
                <Clock aria-hidden size={16} className="text-arena-text-sec" />
              ) : undefined
            }
          />
        ))}
        {management &&
          !canReview &&
          !closed &&
          active === "unanswered" &&
          players.length > 0 && (
            <p className="mt-3 text-arena-body text-arena-text-sec">
              {management.ownerName
                ? workflow("askOwner", { name: management.ownerName })
                : workflow("askOwnerFallback")}
            </p>
          )}
      </CallupRoster>
    </>
  );
}
