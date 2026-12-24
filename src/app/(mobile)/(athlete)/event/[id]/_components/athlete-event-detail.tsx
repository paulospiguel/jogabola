"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { getEvent } from "@/actions/match-sessions.actions";
import { AttendanceTicket } from "@/components/arena/attendance-ticket";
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
import { useEventAttendance } from "@/hooks/use-event-attendance";
import { useEventDetailChat } from "@/hooks/use-event-chat";
import { useMyPaymentForEvent } from "@/hooks/use-my-payment-for-event";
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
}

export function AthleteEventDetail({
  event,
  teamName,
  organizer,
  userId,
  userName,
  initialMyStatus,
}: AthleteEventDetailProps) {
  const t = useTranslations("athleteEventPublic");
  const ticket = useTranslations("ticket");
  const tChat = useTranslations("arenaEventDetail");
  const locale = useLocale();
  const [activeTab, setActiveTab] = useState<string>("list");

  const {
    confirmed,
    reserves,
    pending,
    confirmedCount,
    isRosterHidden,
    isLoading,
    refetch,
  } = useEventAttendance(event.id);

  const {
    myStatus,
    guestReservationId,
    showRsvpSheet,
    setShowRsvpSheet,
    resumePayment,
    setResumePayment,
    actionLoading,
    actionError,
    handleAttendanceSuccess,
    handleConfirm,
    handleCancel,
    handleDecline,
  } = useAthleteEventDetail({
    eventId: event.id,
    userId,
    initialMyStatus,
    priceCents: event.priceCents,
    rosterOnly: event.rosterOnly,
    t: (key: string) => t(key as Parameters<typeof t>[0]),
    refetch,
  });

  const isCancelled =
    event.status === EVENT_STATUS.CANCELLED ||
    String(event.status) === "canceled";
  const total = Number(event.maxParticipants) || 14;
  const isFull = confirmedCount >= total;
  const { payment: myPayment } = useMyPaymentForEvent(
    event.id,
    Boolean(userId && event.priceCents > 0),
  );
  const myPaymentStatus =
    myPayment?.status ??
    confirmed.find(p => p.id === userId)?.paymentStatus ??
    null;
  const canResumePayment =
    myStatus === ATTENDANCE_STATUS.CONFIRMED &&
    !isCancelled &&
    !isLoading &&
    event.priceCents > 0 &&
    (!myPaymentStatus ||
      myPaymentStatus === PAYMENT_STATUS.PENDING ||
      myPaymentStatus === PAYMENT_STATUS.REJECTED ||
      myPaymentStatus === PAYMENT_STATUS.FAILED ||
      myPaymentStatus === PAYMENT_STATUS.REFUNDED);

  const {
    chatEndRef,
    chatMessages,
    handleSendMessage,
    handleDeleteMessage,
    handleCensorMessage,
    isLoadingHistory,
    busyMessageIds,
    inputMessage,
    setInputMessage,
    sending,
  } = useEventDetailChat({
    eventId: event.id,
    currentUserId: userId,
    canChat: myStatus === ATTENDANCE_STATUS.CONFIRMED,
    isCaptain: false,
    initialMessages: [],
    active: activeTab === "chat",
    locale,
  });

  const compact = event.priceCents === 0;
  const compactResponse = compact && Boolean(userId);
  const showRsvpBar =
    !compactResponse &&
    !(myStatus === ATTENDANCE_STATUS.CONFIRMED && !canResumePayment);
  const tabClass =
    "press h-11 min-h-11 flex-1 rounded-none px-0 text-[13px] font-semibold text-arena-text-sec after:bottom-0 after:h-[3px] after:bg-arena-primary data-[state=active]:text-arena-text sm:text-base";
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
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-arena-bg">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col sm:px-4">
        {compact ? (
          <div className="px-4 pt-1 sm:px-0">
            <div className="mb-1 flex items-center justify-between">
              <Link
                href={userId ? "/arena/events" : "/"}
                className="press flex min-h-11 items-center gap-2 text-arena-text"
              >
                <ChevronLeft aria-hidden />
                <span className="font-display text-2xl font-bold">
                  {ticket("title")}
                </span>
              </Link>
              <EventShareButton eventTitle={event.title} t={t} />
            </div>
            <CallupTicket event={event} teamName={teamName} />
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
            onCancel={handleCancel}
            isCancelling={actionLoading}
            t={t}
          />
        )}

        {actionError && !compactResponse && !showRsvpBar && (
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
            className="h-auto! w-full shrink-0 justify-start rounded-none border-b border-arena-border bg-arena-bg px-4 sm:px-0"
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
            {userId && event.priceCents > 0 && (
              <TabsTrigger value="payment" className={tabClass}>
                {t("tabs.payment")}
              </TabsTrigger>
            )}
            {(compact || myStatus === ATTENDANCE_STATUS.CONFIRMED) && (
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
                  confirmed={confirmed}
                  confirmedCount={confirmedCount}
                  capacity={total}
                >
                  {list}
                </CallupRoster>
              )}
              <div className="mt-5">
                <EventNoticeWall eventId={event.id} isManager={false} />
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

          {userId && event.priceCents > 0 && (
            <TabsContent
              value="payment"
              className={cn("flex-1 overflow-auto", tabContentPad)}
            >
              <MyPaymentTab eventId={event.id} />
            </TabsContent>
          )}

          {(compact || myStatus === ATTENDANCE_STATUS.CONFIRMED) && (
            <TabsContent
              value="chat"
              className="flex min-h-0 flex-1 flex-col overflow-hidden pb-1"
            >
              <EventChatTab
                chatMessages={chatMessages}
                chatEndRef={chatEndRef}
                inputMessage={inputMessage}
                onInputChange={setInputMessage}
                onSend={handleSendMessage}
                onDeleteMessage={handleDeleteMessage}
                onCensorMessage={handleCensorMessage}
                onRequestValidate={() => setActiveTab("list")}
                canChat={myStatus === ATTENDANCE_STATUS.CONFIRMED}
                isCaptain={false}
                sending={sending}
                isLoadingHistory={isLoadingHistory}
                busyMessageIds={busyMessageIds}
                t={tChat}
              />
            </TabsContent>
          )}
        </Tabs>
      </main>

      {compactResponse && activeTab === "list" && (
        <div className="sticky bottom-0 z-20 border-t border-arena-border bg-arena-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-3xl">
            {actionError && (
              <p role="alert" className="text-center text-arena-danger">
                {actionError}
              </p>
            )}
            <AttendanceTicket
              compact
              status={myStatus}
              full={isFull}
              cancelled={isCancelled}
              loading={actionLoading || isLoading}
              onConfirm={() => handleConfirm(isCancelled)}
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
      {showRsvpBar && (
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
          onConfirm={() => handleConfirm(isCancelled)}
          onCancel={handleCancel}
          onResumePayment={() => {
            setResumePayment(true);
            setShowRsvpSheet(true);
          }}
          t={t}
        />
      )}

      {showRsvpSheet && (
        <AthleteRsvpSheet
          eventSlug={event.slug}
          eventId={event.id}
          userId={userId}
          resumePayment={resumePayment}
          guestReservationId={guestReservationId}
          onClose={() => {
            setShowRsvpSheet(false);
            setResumePayment(false);
          }}
          onSuccess={handleAttendanceSuccess}
        />
      )}
    </div>
  );
}
