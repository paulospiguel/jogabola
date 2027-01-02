"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useLocale, useNow, useTranslations } from "next-intl";
import { useState } from "react";
import type { getEvent } from "@/actions/match-sessions.actions";
import {
  AttendanceTicket,
  EndedAttendance,
} from "@/components/arena/attendance-ticket";
import { CallupRoster } from "@/components/arena/callup-roster";
import { CallupTicket } from "@/components/arena/callup-ticket";
import { EventChatTab } from "@/components/arena/event-chat-tab";
import { EventNoticeWall } from "@/components/arena/event-notice-wall";
import { LocationMap } from "@/components/arena/location-map";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { EVENT_STATUS } from "@/constants/event-status";
import { PAYMENT_STATUS } from "@/constants/payments";
import type { EventOrganizerInfo } from "@/db/queries/events";
import {
  useEventAttendance,
  useWaitlistPosition,
} from "@/hooks/use-event-attendance";
import { useEventDetailChat } from "@/hooks/use-event-chat";
import { useMyPaymentForEvent } from "@/hooks/use-my-payment-for-event";
import { hasEventEnded } from "@/lib/event-time";
import { eventChatState } from "@/lib/features";
import { cn } from "@/lib/utils";
import { useAthleteEventDetail } from "../_hooks/use-athlete-event-detail";
import { AthleteEventHero, EventShareButton } from "./athlete-event-header";
import { AthleteEventListTab } from "./athlete-event-list-tab";
import { AthleteEventOrganizer } from "./athlete-event-organizer";
import { AthleteEventRsvpBar } from "./athlete-event-rsvp-bar";
import { AthleteRsvpSheet } from "./athlete-rsvp-sheet";
import { CountdownTimer } from "./countdown-timer";
import { MyPaymentTab } from "./my-payment-tab";

type EventData = NonNullable<
  Extract<Awaited<ReturnType<typeof getEvent>>, { success: true }>["data"]
>;

interface AthleteEventDetailProps {
  event: EventData;
  teamName?: string;
  organizer?: EventOrganizerInfo | null;
  userId: string;
  userName: string;
  initialMyStatus: string | null;
  initialReservationId?: number;
  initialGuest: boolean;
  initialManageGuest: boolean;
  initialOpenPayment: boolean;
  realtimeEnabled: boolean;
}

export function AthleteEventDetail({
  event,
  teamName,
  organizer,
  userId,
  userName,
  initialMyStatus,
  initialReservationId,
  initialGuest,
  initialManageGuest,
  initialOpenPayment,
  realtimeEnabled,
}: AthleteEventDetailProps) {
  const t = useTranslations("athleteEventPublic");
  const ticket = useTranslations("ticket");
  const tChat = useTranslations("arenaEventDetail");
  const locale = useLocale();
  const [selectedTab, setActiveTab] = useState<string>(
    initialOpenPayment ? "payment" : "list",
  );
  const [recoverGuest, setRecoverGuest] = useState(initialManageGuest);
  const [autoPay, setAutoPay] = useState(initialOpenPayment);

  const {
    confirmed,
    reserves,
    pending,
    confirmedCount,
    isRosterHidden,
    isLoading,
    refetch,
  } = useEventAttendance(event.id, userId, event.slug);

  const isCancelled =
    event.status === EVENT_STATUS.CANCELLED ||
    String(event.status) === "canceled";
  const now = useNow({ updateInterval: 30000 });
  const past = hasEventEnded(
    { startsAt: event.startDate, endsAt: event.endDate },
    now,
  );
  const {
    myStatus,
    reservation,
    closedByServer,
    setClosedByServer,
    showRsvpSheet,
    setShowRsvpSheet,
    actionLoading,
    actionError,
    handleAttendanceSuccess,
    handleConfirm,
    handleCancel,
    handleDecline,
  } = useAthleteEventDetail({
    eventId: event.id,
    shareToken: event.slug ?? undefined,
    canRespond: !past && !isCancelled,
    userId,
    initialMyStatus,
    priceCents: event.priceCents,
    rosterPriorityHours: event.rosterPriorityHours ?? undefined,
    initialReservationId,
    t: (key: string) => t(key as Parameters<typeof t>[0]),
    refetch,
  });

  const guestVerified = initialGuest || (!userId && Boolean(myStatus));
  const ended = closedByServer || past;
  const inactive = isCancelled || ended;
  const waiting = myStatus === ATTENDANCE_STATUS.RESERVE;
  const isConfirmedParticipant =
    Boolean(userId) && myStatus === ATTENDANCE_STATUS.CONFIRMED;
  const endedNotice = ended && !isCancelled && (
    <EndedAttendance
      status={myStatus}
      loading={actionLoading}
      onDecline={userId ? handleDecline : undefined}
      error={actionError}
    />
  );
  const total = Number(event.maxParticipants) || 14;
  const isFull = confirmedCount >= total;
  const {
    payment: myPayment,
    isLoading: paymentLoading,
    error: paymentError,
  } = useMyPaymentForEvent(
    event.id,
    Boolean((userId || guestVerified) && event.priceCents > 0),
  );
  const myPaymentStatus =
    myPayment?.status ??
    reservation?.protectedPaymentStatus ??
    confirmed.find(p => p.id === userId)?.paymentStatus ??
    null;
  const canResumePayment =
    myStatus === ATTENDANCE_STATUS.CONFIRMED &&
    !isCancelled &&
    !isLoading &&
    !paymentLoading &&
    !paymentError &&
    !reservation?.protectedPaymentStatus &&
    event.priceCents > 0 &&
    (!myPaymentStatus ||
      myPaymentStatus === PAYMENT_STATUS.PENDING ||
      myPaymentStatus === PAYMENT_STATUS.REJECTED ||
      myPaymentStatus === PAYMENT_STATUS.FAILED);

  const compact = event.priceCents === 0;
  const waitlistPosition = useWaitlistPosition(event.id, userId, waiting);
  const chatState = eventChatState({
    eligible: isConfirmedParticipant,
    teaser: Boolean(userId) && compact && !inactive && !waiting,
  });
  const showChat = chatState !== "hidden";
  const showPayment = Boolean(
    (userId || guestVerified) &&
      !compact &&
      (myPayment || (myStatus === ATTENDANCE_STATUS.CONFIRMED && !inactive)),
  );
  const activeTab =
    (!showChat && selectedTab === "chat") ||
    (!showPayment && selectedTab === "payment")
      ? "list"
      : selectedTab;

  const chat = useEventDetailChat({
    eventId: event.id,
    currentUserId: userId,
    canChat: chatState === "available",
    isCaptain: false,
    realtimeEnabled,
    active: activeTab === "chat",
    locale,
  });

  const compactResponse =
    !ended &&
    (compact || myStatus !== ATTENDANCE_STATUS.CONFIRMED) &&
    Boolean(userId || guestVerified);
  const showRsvpBar =
    canResumePayment ||
    (!compactResponse &&
      !ended &&
      !waiting &&
      myStatus !== ATTENDANCE_STATUS.CONFIRMED);
  const tabClass =
    "press h-11 flex-1 rounded-none px-0 text-[clamp(0.75rem,3.35vw,0.875rem)] font-semibold text-arena-text-sec after:bottom-0 after:h-[3px] after:bg-arena-primary data-[state=active]:text-arena-text sm:text-base";
  const tabContentPad = showRsvpBar ? "pb-28 sm:pb-32" : "pb-6";

  const list = (
    <AthleteEventListTab
      userId={userId}
      confirmed={confirmed}
      confirmedCount={confirmedCount}
      isRosterHidden={isRosterHidden}
      reserves={reserves}
      pending={pending}
      priceCents={event.priceCents}
      isLoading={isLoading}
      t={t}
    />
  );
  return (
    <div className="athlete-callup flex min-h-[calc(100vh-3.5rem)] flex-col bg-arena-bg">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col sm:px-4">
        {compact ? (
          <div className="px-4 pt-1 sm:px-0">
            <div className="athlete-heading mb-1 flex items-center justify-between">
              <Link
                href={userId ? "/arena/events" : "/"}
                className="press flex min-h-11 items-center gap-2 text-arena-text"
              >
                <ChevronLeft aria-hidden />
                <h1 className="font-display text-2xl font-bold">
                  {ticket("title")}
                </h1>
              </Link>
              <EventShareButton
                eventTitle={event.title}
                eventRef={event.slug}
                t={t}
              />
            </div>
            {/* `.callups` provides the card's display font and tokens. */}
            <div className="callups p-0!">
              <CallupTicket event={event} teamName={teamName} />
            </div>
            {endedNotice}
            {event.rosterOnly && (
              <p className="my-2 text-sm text-arena-text-sec">
                {t("rosterOnlyNotice")}
              </p>
            )}
          </div>
        ) : (
          <AthleteEventHero
            event={event}
            teamName={teamName}
            organizer={organizer}
            confirmedCount={confirmedCount}
            myStatus={myStatus}
            myPaymentStatus={myPaymentStatus}
            userName={userName}
            isLoading={isLoading}
            onCancel={
              inactive || (!userId && !guestVerified) ? undefined : handleCancel
            }
            endedNotice={endedNotice}
            isCancelling={actionLoading}
            t={t}
          />
        )}

        {!ended && actionError && !compactResponse && !showRsvpBar && (
          <p
            role="alert"
            className="px-4 py-3 text-base font-semibold text-arena-danger sm:px-0"
          >
            {actionError}
          </p>
        )}

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex flex-1 flex-col gap-0 overflow-hidden"
        >
          <TabsList
            variant="line"
            className="h-auto! w-full shrink-0 justify-start rounded-none border-b border-arena-border bg-arena-bg px-2 sm:px-0"
          >
            <TabsTrigger value="list" className={tabClass}>
              {tChat("callup.roster")}
            </TabsTrigger>
            {compact && (
              <TabsTrigger value="teams" className={tabClass}>
                {tChat("tabs.teams")}
              </TabsTrigger>
            )}
            <TabsTrigger value="location" className={tabClass}>
              {tChat("callup.location")}
            </TabsTrigger>
            {showPayment && (
              <TabsTrigger value="payment" className={tabClass}>
                {t("tabs.payment")}
              </TabsTrigger>
            )}
            {showChat && (
              <TabsTrigger value="chat" className={tabClass}>
                {t("tabs.chat")}
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent
            value="list"
            forceMount
            className={cn(
              "flex-1 overflow-auto data-[state=inactive]:hidden",
              tabContentPad,
            )}
          >
            <div className="px-4 pt-1 sm:px-0">
              {isLoading ? (
                list
              ) : (
                <CallupRoster
                  closed={inactive}
                  confirmed={confirmed}
                  confirmedCount={confirmedCount}
                  capacity={total}
                >
                  {list}
                </CallupRoster>
              )}
              <div className="mt-5">
                <EventNoticeWall
                  eventId={event.id}
                  shareToken={event.slug}
                  isManager={false}
                />
              </div>
            </div>
          </TabsContent>
          {compact && (
            <TabsContent value="teams" className="space-y-4 p-4">
              <AthleteEventOrganizer
                organizer={organizer ?? null}
                teamName={teamName}
                t={t}
              />
              <CountdownTimer
                targetDate={event.startDate}
                forceZero={isCancelled}
                concludedLabel={t("countdownEnded")}
                labels={{
                  days: t("countdownUnits.days"),
                  hours: t("countdownUnits.hours"),
                  minutes: t("countdownUnits.minutes"),
                  seconds: t("countdownUnits.seconds"),
                }}
              />
            </TabsContent>
          )}

          <TabsContent
            value="location"
            className={cn("flex-1 overflow-auto", tabContentPad)}
          >
            <div className="px-4 py-4 sm:px-0">
              <LocationMap location={event.location} />
              {event.description && (
                <div className="mt-4 rounded-2xl border border-arena-border bg-arena-surface p-4">
                  <p className="mb-1 text-[10px] arena-pilot:text-sm font-bold uppercase tracking-wider text-arena-text-muted">
                    {t("notes")}
                  </p>
                  <p className="text-[13px] arena-pilot:text-base text-arena-text-sec">
                    {event.description}
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          {showPayment && (
            <TabsContent
              value="payment"
              className={cn("flex-1 overflow-auto", tabContentPad)}
            >
              <MyPaymentTab eventId={event.id} eventRef={event.slug} />
            </TabsContent>
          )}

          {showChat && (
            <TabsContent
              value="chat"
              className="flex h-[min(70dvh,42rem)] min-h-72 flex-none flex-col overflow-hidden pb-1"
            >
              <EventChatTab
                {...chat}
                onRequestValidate={() => setActiveTab("list")}
              />
            </TabsContent>
          )}
        </Tabs>
      </main>

      {compactResponse &&
        (compact ? activeTab === "list" : activeTab !== "chat") && (
          <div className="athlete-response sticky bottom-0 z-20 border-t border-arena-border bg-arena-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <div className="mx-auto max-w-3xl">
              {actionError && (
                <p role="alert" className="text-center text-arena-danger">
                  {actionError}
                </p>
              )}
              <AttendanceTicket
                compact
                event={event}
                status={myStatus}
                waitlistPosition={waitlistPosition}
                full={isFull}
                cancelled={isCancelled}
                loading={actionLoading || isLoading}
                onConfirm={() => handleConfirm(inactive)}
                onDecline={
                  myStatus === ATTENDANCE_STATUS.CONFIRMED ||
                  myStatus === ATTENDANCE_STATUS.RESERVE
                    ? handleCancel
                    : handleDecline
                }
              />
            </div>
          </div>
        )}
      {!userId &&
        !guestVerified &&
        !inactive &&
        (waiting || (compact && myStatus === ATTENDANCE_STATUS.CONFIRMED)) && (
          <output className="athlete-response sticky bottom-0 bg-arena-surface px-4 py-5 text-center font-bold text-arena-text">
            {ticket(waiting ? "reserve" : "confirmed")}
          </output>
        )}
      {showRsvpBar && activeTab !== "chat" && (
        <AthleteEventRsvpBar
          eventSlug={event.slug}
          eventId={event.id}
          userId={userId}
          myStatus={myStatus}
          isCancelled={isCancelled}
          isFull={isFull}
          canResumePayment={canResumePayment}
          actionLoading={actionLoading}
          actionError={actionError}
          onConfirm={() => handleConfirm(inactive)}
          onCancel={handleCancel}
          onResumePayment={() =>
            reservation ? setShowRsvpSheet(true) : handleConfirm(inactive)
          }
          t={t}
        />
      )}

      {!userId &&
        !guestVerified &&
        !recoverGuest &&
        !showRsvpSheet &&
        !event.rosterOnly && (
          <button
            type="button"
            className="press mx-auto min-h-11 px-4 font-semibold text-arena-primary"
            onClick={() => setRecoverGuest(true)}
          >
            {t("manageGuest")}
          </button>
        )}
      {(recoverGuest ||
        (autoPay && canResumePayment && reservation) ||
        (showRsvpSheet && (!inactive || canResumePayment))) && (
        <AthleteRsvpSheet
          event={event}
          reservation={recoverGuest ? undefined : reservation}
          manageGuest={recoverGuest}
          onEnded={() => setClosedByServer(true)}
          onClose={() => {
            setShowRsvpSheet(false);
            setRecoverGuest(false);
            setAutoPay(false);
          }}
          onSuccess={handleAttendanceSuccess}
        />
      )}
    </div>
  );
}
