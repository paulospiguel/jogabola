"use client";

import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, MessageSquare, Settings2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  cancelUserAttendance,
  confirmUserAttendance,
  type EventRosterEntry,
  upsertAttendance,
} from "@/actions/attendance.actions";
import type { ChatMessage } from "@/actions/event-chat.actions";
import { AttendanceTicket } from "@/components/arena/attendance-ticket";
import { CallupTicket } from "@/components/arena/callup-ticket";
import { EditEventSheet } from "@/components/arena/edit-event-sheet";
import { EventChatTab } from "@/components/arena/event-chat-tab";
import { EventNoticeWall } from "@/components/arena/event-notice-wall";
import { attachDialogFocusTrap } from "@/components/arena/focus-trap";
import { ShareEventSheet } from "@/components/arena/share-event-sheet";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ATTENDANCE_STATUS, isCancelledStatus } from "@/constants/attendance";
import { useEventDetailChat } from "@/hooks/use-event-chat";
import { useTeams } from "@/hooks/use-teams";

import { cn } from "@/lib/utils";
import type { EventStatus } from "@/types/events";
import { EventActionBar } from "./event-action-bar";
import { EventLocationTab } from "./event-location-tab";
import { EventRosterTab } from "./event-roster-tab";

import { EventTeamsTab } from "./event-teams-tab";

interface EventDetailProps {
  event: {
    id: number;
    slug?: string | null;
    coverImageUrl?: string | null;
    title: string;
    type: string;
    location: string;
    startDate: Date | string;
    status: EventStatus;
    recurrence: string;
    recurrenceGroupId: string | null;
    teamId: number;
    maxParticipants?: string | null;
    priceCents?: number;
    paymentRequired?: boolean;
    paymentDeadlineHours?: number | null;
    rosterOnly?: boolean;
    rosterPriorityHours?: number | null;
    description?: string | null;
    transferRequiresProof?: boolean;
  };
  userId: string;
  canEdit?: boolean;
  isAthlete: boolean;
  canManageAttendance: boolean;
  canManageNotices?: boolean;
  mainRoster: EventRosterEntry[];
  canChat: boolean;
  initialChatMessages: ChatMessage[];
  initialMyStatus?: string | null;
}

type Tab = "roster" | "teams" | "location" | "chat";

export function EventDetail({
  event,
  userId,
  canEdit = false,
  canManageAttendance,
  isAthlete,
  canManageNotices = false,
  mainRoster,
  canChat,
  initialChatMessages,
  initialMyStatus,
}: EventDetailProps) {
  const { myTeams } = useTeams();
  const team = myTeams?.find(item => item.id === event.teamId);
  const ticket = useTranslations("ticket");
  const queryClient = useQueryClient();
  const submitting = useRef(false);
  const t = useTranslations("arenaEventDetail");
  const tEvents = useTranslations("arenaEvents");
  const tRsvpErrors = useTranslations("athleteRsvp.errors");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();

  const beforeChat = useRef<Tab>("roster");
  const [activeTab, setActiveTab] = useState<Tab>("roster");
  const [myStatus, setMyStatus] = useState<string | null>(
    initialMyStatus ?? null,
  );
  const [_isEditing, setIsEditing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const chatDialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (activeTab !== "chat" || !mounted || !chatDialogRef.current) return;
    return attachDialogFocusTrap({
      dialog: chatDialogRef.current,
      onEscape: () => setActiveTab(beforeChat.current),
    });
  }, [activeTab, mounted]);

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
    canChat,
    isCaptain: canEdit,
    initialMessages: initialChatMessages,
    active: activeTab === "chat",
    locale,
  });

  const filledSpots = mainRoster.length;
  const totalSpots =
    Number(event.maxParticipants) > 0 ? Number(event.maxParticipants) : 14;
  const playing = isAthlete || Boolean(initialMyStatus);
  const cancelled = isCancelledStatus(event.status);
  const resolveAttendanceError = (error?: string) => {
    switch (error) {
      case "EVENT_NOT_FOUND":
        return tEvents("eventNotFound");
      case "EVENT_ROSTER_ONLY":
        return tRsvpErrors("rosterOnly");
      case "EVENT_CANCELLED":
        return tRsvpErrors("eventCancelled");
      case "EVENT_ENDED":
        return tRsvpErrors("eventEnded");
      case "EVENT_ROSTER_PRIORITY":
        return tRsvpErrors("rosterPriority", {
          hours: event.rosterPriorityHours ?? 0,
        });
      case "EVENT_HAS_FINES":
        return tRsvpErrors("hasFines");
      case "TEAM_ARCHIVED":
        return tEvents("errors.TEAM_ARCHIVED");
      case "UNAUTHORIZED":
        return tCommon("error");
      default:
        return tRsvpErrors("confirmAttendance");
    }
  };

  const resolveCancelError = (error?: string) => {
    switch (error) {
      case "EVENT_NOT_FOUND":
        return tEvents("eventNotFound");
      case "TEAM_ARCHIVED":
        return tEvents("errors.TEAM_ARCHIVED");
      case "UNAUTHORIZED":
        return tCommon("error");
      default:
        return tEvents("errorUpdating");
    }
  };

  const refreshAttendance = () => {
    void queryClient.invalidateQueries({ queryKey: ["event", event.id] });
    void queryClient.invalidateQueries({ queryKey: ["events", event.teamId] });
    void queryClient.invalidateQueries({
      queryKey: ["dashboard", "events", event.teamId],
    });
    router.refresh();
  };

  const handleConfirmAttendance = async () => {
    if (submitting.current) return;
    submitting.current = true;
    setActionLoading(true);
    setActionError(null);
    try {
      const result = await confirmUserAttendance(event.id);
      if (result.success) {
        setMyStatus(result.status ?? ATTENDANCE_STATUS.CONFIRMED);
        refreshAttendance();
      } else {
        setActionError(resolveAttendanceError(result.error));
      }
    } catch {
      setActionError(tRsvpErrors("confirmAttendance"));
    } finally {
      submitting.current = false;
      setActionLoading(false);
    }
  };

  const handleDeclineAttendance = async () => {
    if (submitting.current) return;
    submitting.current = true;
    setActionLoading(true);
    setActionError(null);
    try {
      const hasSpot =
        myStatus === ATTENDANCE_STATUS.CONFIRMED ||
        myStatus === ATTENDANCE_STATUS.RESERVE;
      const result = hasSpot
        ? await cancelUserAttendance(event.id)
        : await upsertAttendance({
            matchSessionId: event.id,
            playerId: userId,
            status: "unavailable",
          });
      if (result.success) {
        setMyStatus(hasSpot ? null : "unavailable");
        refreshAttendance();
      } else {
        setActionError(
          resolveCancelError(
            typeof result.error === "string" ? result.error : result.error.code,
          ),
        );
      }
    } catch {
      setActionError(tEvents("errorUpdating"));
    } finally {
      submitting.current = false;
      setActionLoading(false);
    }
  };

  const tabs = [
    ["roster", t("callup.roster")],
    ["teams", t("tabs.teams")],
    ["location", t("callup.location")],
    ["chat", t("tabs.chat")],
  ] as const;

  return (
    <motion.div
      className="px-4 pb-24 md:pb-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22 }}
    >
      <div className="mx-auto grid max-w-xl gap-3 lg:max-w-5xl lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start lg:gap-8 lg:grid-rows-[auto_1fr]">
        <div className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-1">
            <button
              type="button"
              className="press flex min-h-11 items-center gap-2 text-left text-arena-text"
              onClick={() => router.push("/arena/events")}
            >
              <ChevronLeft aria-hidden />
              <span>
                <span className="jb-font-esports block text-[30px] font-bold leading-none tracking-tight text-arena-text">
                  {ticket("title")}
                </span>
                {!playing && (
                  <span className="block text-xs text-arena-text-sec">
                    {t("callup.nonPlaying")}
                  </span>
                )}
              </span>
            </button>
            <div className="flex items-center gap-1">
              <EventActionBar onShare={() => setShareOpen(true)} />
              {canEdit && (
                <Button
                  type="button"
                  aria-label={tEvents("editInfo")}
                  onClick={() => setIsEditing(true)}
                  className="press size-11 rounded-xl border border-arena-border bg-arena-surface text-arena-text-sec hover:bg-arena-surface-el"
                >
                  <Settings2 aria-hidden size={16} />
                </Button>
              )}
            </div>
          </div>
          <CallupTicket event={event} teamName={team?.name} />
          {cancelled && (
            <output className="mt-2 text-center font-bold text-arena-danger">
              {t("actions.cancelled")}
            </output>
          )}
        </div>

        <Tabs
          value={activeTab}
          activationMode="manual"
          onValueChange={val => {
            if (val === "chat") beforeChat.current = activeTab;
            setActiveTab(val as Tab);
          }}
          className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <TabsList
            variant="line"
            className="w-full h-auto! gap-1 border-b border-arena-border p-0"
          >
            {tabs.map(([id, label]) => (
              <TabsTrigger
                key={id}
                value={id}
                className="press min-h-11 rounded-none px-0 text-[14px] font-medium text-arena-text-sec after:bottom-0 after:h-[3px] after:bg-[#14532d] data-[state=active]:font-bold data-[state=active]:text-[#14532d] dark:after:bg-arena-primary dark:data-[state=active]:text-arena-text sm:text-base"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent
            value="roster"
            forceMount
            className="pt-1 data-[state=inactive]:hidden"
          >
            <EventRosterTab
              eventId={event.id}
              userId={userId}
              isManager={canManageAttendance}
              canRemind={canManageNotices && !cancelled}
              eventTitle={event.title}
              eventSlug={event.slug}
              capacity={totalSpots}
              priceCents={event.priceCents ?? 0}
            />
            <div className="mt-5">
              <EventNoticeWall
                eventId={event.id}
                isManager={canManageNotices}
              />
            </div>
          </TabsContent>

          <TabsContent
            value="teams"
            className="flex-1 overflow-y-auto p-4 pb-24 outline-none focus-visible:outline-none focus-visible:ring-0 sm:p-6 md:pb-6"
          >
            <EventTeamsTab
              eventId={event.id}
              roster={mainRoster}
              filledSpots={filledSpots}
              totalSpots={totalSpots}
              t={t}
            />
          </TabsContent>

          <TabsContent
            value="location"
            className="flex-1 overflow-y-auto p-4 pb-24 outline-none focus-visible:outline-none focus-visible:ring-0 sm:p-6 md:pb-6"
          >
            <EventLocationTab
              location={event.location}
              eventId={event.id}
              canEdit={canEdit}
              t={t}
            />
          </TabsContent>
        </Tabs>
        {playing && !cancelled && activeTab === "roster" && (
          <div
            className={cn(
              "border-t border-arena-border bg-arena-bg py-3 lg:static lg:col-start-1 lg:row-start-2",
              !canManageAttendance &&
                !canManageNotices &&
                "sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-10 md:bottom-0",
            )}
          >
            {actionError && (
              <p role="alert" className="mb-2 text-arena-danger">
                {actionError}
              </p>
            )}
            <AttendanceTicket
              compact
              status={myStatus}
              full={filledSpots >= totalSpots}
              loading={actionLoading}
              onConfirm={handleConfirmAttendance}
              onDecline={handleDeclineAttendance}
            />
          </div>
        )}
      </div>

      {shareOpen && (
        <ShareEventSheet
          event={{
            id: event.id,
            title: event.title,
            startDate: event.startDate,
            location: event.location,
          }}
          onClose={() => setShareOpen(false)}
        />
      )}

      {_isEditing && (
        <EditEventSheet event={event} onClose={() => setIsEditing(false)} />
      )}

      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {activeTab === "chat" && (
              <motion.div
                ref={chatDialogRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label={t("tabs.chat")}
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed inset-0 z-[90] flex flex-col bg-arena-bg pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] outline-none"
              >
                {/* Custom chat header */}
                <div className="flex shrink-0 items-center gap-3 border-b border-arena-border bg-arena-surface px-4 py-3">
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label={tCommon("back")}
                    onClick={() => setActiveTab(beforeChat.current)}
                    className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full p-0 text-arena-text-sec hover:bg-arena-surface-el hover:text-arena-text"
                  >
                    <ChevronLeft aria-hidden="true" size={24} />
                  </Button>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-arena-info/25 bg-arena-info/10">
                      <MessageSquare
                        aria-hidden="true"
                        className="h-5 w-5 text-arena-info"
                      />
                    </div>
                    <div className="truncate">
                      <h2 className="truncate text-[15px] arena-pilot:text-base font-bold text-arena-text">
                        {event.title}
                      </h2>
                      <p className="text-[11px] arena-pilot:text-sm font-medium uppercase tracking-wider text-arena-text-sec">
                        {t("tabs.chat")}
                      </p>
                    </div>
                  </div>
                </div>

                <EventChatTab
                  chatMessages={chatMessages}
                  chatEndRef={chatEndRef}
                  inputMessage={inputMessage}
                  onInputChange={setInputMessage}
                  onSend={handleSendMessage}
                  onDeleteMessage={handleDeleteMessage}
                  onCensorMessage={handleCensorMessage}
                  onRequestValidate={() => setActiveTab("roster")}
                  canChat={canChat}
                  isCaptain={canEdit}
                  sending={sending}
                  isLoadingHistory={isLoadingHistory}
                  busyMessageIds={busyMessageIds}
                  t={t}
                />
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </motion.div>
  );
}
