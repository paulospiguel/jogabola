"use client";

import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  LockKeyhole,
  MapPin,
  MessageSquare,
  Settings2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useNow, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  cancelUserAttendance,
  confirmUserAttendance,
  type EventRosterEntry,
  upsertAttendance,
} from "@/actions/attendance.actions";
import {
  AttendanceTicket,
  EndedAttendance,
} from "@/components/arena/attendance-ticket";
import { EditEventSheet } from "@/components/arena/edit-event-sheet";
import { EventChatTab } from "@/components/arena/event-chat-tab";
import { EventNoticeWall } from "@/components/arena/event-notice-wall";
import { FixturePhoto } from "@/components/arena/fixture-photo";
import { attachDialogFocusTrap } from "@/components/arena/focus-trap";
import { ShareEventSheet } from "@/components/arena/share-event-sheet";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ATTENDANCE_STATUS, isCancelledStatus } from "@/constants/attendance";
import { useArenaTask } from "@/hooks/use-arena-task";
import { useEventDetailChat } from "@/hooks/use-event-chat";
import { useTeams } from "@/hooks/use-teams";

import { hasEventEnded } from "@/lib/event-time";
import { eventChatState } from "@/lib/features";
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
    endDate?: Date | string | null;
    status: EventStatus;
    recurrence: string;
    recurrenceGroupId: string | null;
    teamId: number;
    maxParticipants?: string | null;
    priceCents?: number;
    currency?: string;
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
  realtimeEnabled: boolean;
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
  realtimeEnabled,
  initialMyStatus,
}: EventDetailProps) {
  const { myTeams } = useTeams();
  const team = myTeams?.find(item => item.id === event.teamId);
  const c = useTranslations("callups");
  const date = new Date(event.startDate);
  const now = useNow({ updateInterval: 30000 });
  const [closedByServer, setClosedByServer] = useState(false);
  const ended =
    closedByServer ||
    hasEventEnded({ startsAt: event.startDate, endsAt: event.endDate }, now);
  const ticket = useTranslations("ticket");
  const queryClient = useQueryClient();
  const submitting = useRef(false);
  const t = useTranslations("arenaEventDetail");
  const tEvents = useTranslations("arenaEvents");
  const tRsvpErrors = useTranslations("athleteRsvp.errors");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();

  const reduceMotion = useReducedMotion();
  const beforeChat = useRef<Tab>("roster");
  const [activeTab, setActiveTab] = useState<Tab>("roster");
  const [myStatus, setMyStatus] = useState<string | null>(
    initialMyStatus ?? null,
  );
  const [isEditing, setIsEditing] = useState(false);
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

  const chatState = eventChatState({
    eligible: canEdit || myStatus === ATTENDANCE_STATUS.CONFIRMED,
    teaser: true,
  });
  const canChat = chatState === "available";
  const chat = useEventDetailChat({
    eventId: event.id,
    currentUserId: userId,
    canChat,
    realtimeEnabled,
    isCaptain: canEdit,
    active: activeTab === "chat",
    locale,
  });

  const filledSpots = mainRoster.length;
  const totalSpots =
    Number(event.maxParticipants) > 0 ? Number(event.maxParticipants) : 14;
  const playing = isAthlete || Boolean(initialMyStatus);
  const cancelled = isCancelledStatus(event.status);
  const trackResponse = useArenaTask(
    "attendance",
    event.id,
    playing && !cancelled && !ended,
    true,
  );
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
    if (submitting.current || ended || cancelled) return;
    submitting.current = true;
    setActionLoading(true);
    setActionError(null);
    trackResponse("first_action");
    try {
      const result = await confirmUserAttendance(event.id);
      trackResponse(result.success ? "completed" : "error");
      if (result.success) {
        setMyStatus(result.status ?? ATTENDANCE_STATUS.CONFIRMED);
        refreshAttendance();
      } else {
        if (result.error === "EVENT_ENDED") setClosedByServer(true);
        setActionError(resolveAttendanceError(result.error));
      }
    } catch {
      trackResponse("error");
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
    trackResponse("first_action");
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
      trackResponse(result.success ? "completed" : "error");
      if (result.success) {
        setMyStatus(hasSpot ? null : "unavailable");
        refreshAttendance();
      } else {
        const code =
          typeof result.error === "string" ? result.error : result.error.code;
        if (code === "EVENT_ENDED") setClosedByServer(true);
        setActionError(
          code === "EVENT_ENDED"
            ? tRsvpErrors("eventEnded")
            : resolveCancelError(code),
        );
      }
    } catch {
      trackResponse("error");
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
    ...(chatState === "hidden" ? [] : [["chat", t("tabs.chat")] as const]),
  ] as const;

  return (
    <div className="callups">
      <div className="fixture-detail">
        <div className="min-w-0">
          <header className="fixture-tools">
            <button
              type="button"
              className="press"
              aria-label={tCommon("back")}
              onClick={() => router.push("/arena/events")}
            >
              <ChevronLeft aria-hidden />
            </button>
            <h1>{ticket("title")}</h1>
            <EventActionBar onShare={() => setShareOpen(true)} />
            {canEdit && (
              <button
                type="button"
                aria-label={tEvents("editInfo")}
                onClick={() => setIsEditing(true)}
                className="press"
              >
                <Settings2 aria-hidden size={21} />
              </button>
            )}
          </header>
          <article className="fixture-face fixture-stub">
            <FixturePhoto cover={event.coverImageUrl} />
            {mounted && team?.name && (
              <span className="sr-only">{team.name}</span>
            )}
            <span className="fixture-label">
              {new Intl.DateTimeFormat(locale, {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
              })
                .formatToParts(date)
                .filter(part => part.type !== "literal")
                .map(part => part.value.replaceAll(".", ""))
                .join(" ")}
            </span>
            <h2>{event.title}</h2>
            <time dateTime={date.toISOString()}>
              {date.toLocaleTimeString(locale, {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              })}
            </time>
            {event.location && (
              <p>
                <MapPin aria-hidden />
                {event.location}
              </p>
            )}
          </article>
          {!cancelled && ended && (
            <EndedAttendance
              status={myStatus}
              loading={actionLoading}
              onDecline={playing ? handleDeclineAttendance : undefined}
              error={actionError}
            />
          )}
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
          className="fixture-tabs min-w-0"
        >
          <TabsList
            variant="line"
            className="w-full h-auto! gap-1 border-b border-arena-border p-0"
          >
            {tabs.map(([id, label]) => (
              <TabsTrigger
                key={id}
                value={id}
                className="press min-h-11 rounded-none px-0 text-[14px] font-medium text-arena-text-sec after:bottom-0 after:h-[3px] after:bg-arena-primary data-[state=active]:font-bold data-[state=active]:text-arena-primary dark:after:bg-arena-primary dark:data-[state=active]:text-arena-text sm:text-base"
              >
                {id === "chat" && !canChat && (
                  <LockKeyhole size={14} aria-hidden />
                )}
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent
            value="roster"
            forceMount
            className="pt-1 data-[state=inactive]:hidden"
          >
            {playing && !cancelled && !ended && activeTab === "roster" && (
              <div className="fixture-reply">
                {actionError && (
                  <p role="alert" className="mb-2 text-arena-danger">
                    {actionError}
                  </p>
                )}
                <AttendanceTicket
                  compact
                  event={event}
                  chatLocked={chatState === "locked"}
                  status={myStatus}
                  full={filledSpots >= totalSpots}
                  loading={actionLoading}
                  onConfirm={handleConfirmAttendance}
                  onDecline={handleDeclineAttendance}
                />
              </div>
            )}
            <EventRosterTab
              closed={ended || cancelled}
              eventId={event.id}
              userId={userId}
              isManager={canManageAttendance}
              canRemind={canManageNotices && !cancelled && !ended}
              capacity={totalSpots}
              priceCents={event.priceCents ?? 0}
            />
            {!playing &&
              (canEdit || canManageAttendance || canManageNotices) && (
                <p className="fixture-role">{c("organiser")}</p>
              )}
            <div className="mt-3">
              <EventNoticeWall
                collapsible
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

      {isEditing && (
        <EditEventSheet event={event} onClose={() => setIsEditing(false)} />
      )}

      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {chatState !== "hidden" && activeTab === "chat" && (
              <motion.div
                ref={chatDialogRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label={t("tabs.chat")}
                initial={reduceMotion ? false : { y: "100%" }}
                animate={{ y: 0 }}
                exit={reduceMotion ? undefined : { y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed inset-0 z-[90] flex flex-col bg-arena-bg pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] outline-none"
              >
                {/* Custom chat header */}
                <div className="flex shrink-0 items-center gap-3 border-b border-arena-border bg-arena-surface px-4 py-2 sm:px-[max(1.5rem,calc(50%-24rem))] sm:py-3">
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label={tCommon("back")}
                    onClick={() => setActiveTab(beforeChat.current)}
                    className="press -ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full p-0 text-arena-text-sec hover:bg-arena-surface-el hover:text-arena-text"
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
                  {...chat}
                  onRequestValidate={
                    playing &&
                    !ended &&
                    !cancelled &&
                    myStatus !== ATTENDANCE_STATUS.RESERVE
                      ? () => setActiveTab("roster")
                      : undefined
                  }
                />
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
