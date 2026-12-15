"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { getEvent } from "@/actions/match-sessions.actions";
import { EventChatTab } from "@/components/arena/event-chat-tab";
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
import { AthleteEventHero } from "./athlete-event-header";
import { AthleteEventListTab } from "./athlete-event-list-tab";
import { AthleteEventRsvpBar } from "./athlete-event-rsvp-bar";
import { AthleteRsvpSheet } from "./athlete-rsvp-sheet";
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
  } = useAthleteEventDetail({
    eventId: event.id,
    userId,
    userName,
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

  const showRsvpBar = !(
    myStatus === ATTENDANCE_STATUS.CONFIRMED && !canResumePayment
  );
  const tabContentPad = showRsvpBar ? "pb-28 sm:pb-32" : "pb-6";

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-arena-bg">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col sm:px-4">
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
          t={t}
        />

        {actionError && !showRsvpBar && (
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
            className="h-auto w-full shrink-0 justify-start rounded-none border-b border-arena-border bg-arena-bg px-0"
          >
            <TabsTrigger
              value="list"
              className="min-h-11 flex-1 rounded-none border-b-2 border-transparent py-3 text-[13px] arena-pilot:text-base font-semibold text-arena-text-muted transition-colors after:hidden data-[state=active]:border-arena-primary data-[state=active]:bg-transparent data-[state=active]:text-arena-primary dark:data-[state=active]:border-arena-primary dark:data-[state=active]:bg-transparent"
            >
              {t("tabs.squad")}
            </TabsTrigger>
            <TabsTrigger
              value="location"
              className="min-h-11 flex-1 rounded-none border-b-2 border-transparent py-3 text-[13px] arena-pilot:text-base font-semibold text-arena-text-muted transition-colors after:hidden data-[state=active]:border-arena-primary data-[state=active]:bg-transparent data-[state=active]:text-arena-primary dark:data-[state=active]:border-arena-primary dark:data-[state=active]:bg-transparent"
            >
              {t("tabs.location")}
            </TabsTrigger>
            {userId && event.priceCents > 0 && (
              <TabsTrigger
                value="payment"
                className="min-h-11 flex-1 rounded-none border-b-2 border-transparent py-3 text-[13px] arena-pilot:text-base font-semibold text-arena-text-muted transition-colors after:hidden data-[state=active]:border-arena-primary data-[state=active]:bg-transparent data-[state=active]:text-arena-primary dark:data-[state=active]:border-arena-primary dark:data-[state=active]:bg-transparent"
              >
                {t("tabs.payment")}
              </TabsTrigger>
            )}
            {myStatus === ATTENDANCE_STATUS.CONFIRMED && (
              <TabsTrigger
                value="chat"
                className="min-h-11 flex-1 rounded-none border-b-2 border-transparent py-3 text-[13px] arena-pilot:text-base font-semibold text-arena-text-muted transition-colors after:hidden data-[state=active]:border-arena-primary data-[state=active]:bg-transparent data-[state=active]:text-arena-primary dark:data-[state=active]:border-arena-primary dark:data-[state=active]:bg-transparent"
              >
                {t("tabs.chat") ?? "Chat"}
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent
            value="list"
            className={cn("flex-1 overflow-auto", tabContentPad)}
          >
            <AthleteEventListTab
              eventId={event.id}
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
          </TabsContent>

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

          {myStatus === ATTENDANCE_STATUS.CONFIRMED && (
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
                canChat={true}
                isCaptain={false}
                sending={sending}
                t={tChat}
              />
            </TabsContent>
          )}
        </Tabs>
      </main>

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
