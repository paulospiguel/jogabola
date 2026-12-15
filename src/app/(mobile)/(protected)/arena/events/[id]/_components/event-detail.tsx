"use client";

import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  ChevronLeft,
  Clock,
  Compass,
  List,
  type LucideIcon,
  MapPin,
  MessageSquare,
  Settings2,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  cancelUserAttendance,
  confirmUserAttendance,
  type EventRosterEntry,
} from "@/actions/attendance.actions";
import type { ChatMessage } from "@/actions/event-chat.actions";
import { EditEventSheet } from "@/components/arena/edit-event-sheet";
import { EventChatTab } from "@/components/arena/event-chat-tab";
import { EventNoticeWall } from "@/components/arena/event-notice-wall";
import { attachDialogFocusTrap } from "@/components/arena/focus-trap";
import { ShareEventSheet } from "@/components/arena/share-event-sheet";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { useEventDetailChat } from "@/hooks/use-event-chat";
import { useTeams } from "@/hooks/use-teams";
import { personalResponseLabel } from "@/lib/arena-personal-response";
import { cn, formatTime } from "@/lib/utils";
import { useArenaTheme } from "@/providers/arena-theme";
import type { EventStatus } from "@/types/events";
import { EventActionBar } from "./event-action-bar";
import { EventLocationTab } from "./event-location-tab";
import { EventRosterTab } from "./event-roster-tab";
import { EventSpotsProgress } from "./event-spots-progress";
import { EventTeamsTab } from "./event-teams-tab";

interface EventDetailProps {
  event: {
    id: number;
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
  canManageNotices?: boolean;
  mainRoster: EventRosterEntry[];
  canChat: boolean;
  initialChatMessages: ChatMessage[];
  initialMyStatus?: string | null;
}

type Tab = "roster" | "teams" | "location" | "chat";

function PersonalResponse({
  teamId,
  status,
}: {
  teamId: number;
  status: string | null;
}) {
  const t = useTranslations("athleteEventPublic");
  const { myTeams } = useTeams();
  const team = myTeams?.find(item => item.id === teamId);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-arena-border pt-3 text-base">
      {team && <span className="font-semibold wrap-anywhere">{team.name}</span>}
      <output className="font-semibold text-arena-text">
        {t(personalResponseLabel(status))}
      </output>
    </div>
  );
}

export function EventDetail({
  event,
  userId,
  canEdit = false,
  canManageNotices = false,
  mainRoster,
  canChat,
  initialChatMessages,
  initialMyStatus,
}: EventDetailProps) {
  const { enabled } = useArenaTheme();
  const queryClient = useQueryClient();
  const submitting = useRef(false);
  const t = useTranslations("arenaEventDetail");
  const tEvents = useTranslations("arenaEvents");
  const tRsvpErrors = useTranslations("athleteRsvp.errors");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();

  const eventDate =
    typeof event.startDate === "string"
      ? new Date(event.startDate)
      : event.startDate;
  const formattedDate = eventDate.toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const formattedTime = formatTime(eventDate);

  const eventTypeLabel = t(`types.${event.type}`, {
    defaultValue: event.type === "training" ? t("training") : t("titleJogo"),
  });
  const eventRecurrenceLabel = t(`recurrence.${event.recurrence}`, {
    defaultValue: event.recurrence,
  });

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
      onEscape: () => setActiveTab("roster"),
    });
  }, [activeTab, mounted]);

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
    canChat,
    isCaptain: canEdit,
    initialMessages: initialChatMessages,
    active: activeTab === "chat",
    locale,
  });

  const parsedCapacity = event.maxParticipants
    ? Number.parseInt(event.maxParticipants, 10)
    : Number.NaN;
  const filledSpots = mainRoster.length;
  const totalSpots = Number.isFinite(parsedCapacity)
    ? parsedCapacity
    : filledSpots;

  const resolveAttendanceError = (error?: string) => {
    switch (error) {
      case "EVENT_NOT_FOUND":
        return tEvents("eventNotFound");
      case "EVENT_ROSTER_ONLY":
        return tRsvpErrors("rosterOnly");
      case "EVENT_CANCELLED":
        return tRsvpErrors("eventCancelled");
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

  const handleConfirmAttendance = async () => {
    if (submitting.current) return;
    submitting.current = true;
    setActionLoading(true);
    setActionError(null);
    try {
      const result = await confirmUserAttendance(event.id);
      if (result.success) {
        setMyStatus(result.status ?? ATTENDANCE_STATUS.CONFIRMED);
        void queryClient.invalidateQueries({
          queryKey: ["event", event.id, "attendance"],
        });
        router.refresh();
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

  const handleCancelAttendance = async () => {
    if (submitting.current) return;
    submitting.current = true;
    setActionLoading(true);
    setActionError(null);
    try {
      const result = await cancelUserAttendance(event.id);
      if (result.success) {
        setMyStatus(null);
        void queryClient.invalidateQueries({
          queryKey: ["event", event.id, "attendance"],
        });
        router.refresh();
      } else {
        setActionError(resolveCancelError(result.error));
      }
    } catch {
      setActionError(tEvents("errorUpdating"));
    } finally {
      submitting.current = false;
      setActionLoading(false);
    }
  };

  const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
    { id: "roster", label: t("tabs.roster"), icon: List },
    { id: "teams", label: t("tabs.teams"), icon: Users },
    { id: "location", label: t("tabs.location"), icon: MapPin },
    // { id: "chat", label: t("tabs.chat"), icon: MessageSquare },
  ];

  const TAB_NAME = {
    roster: t("tabs.roster"),
    teams: t("tabs.teams"),
    location: t("tabs.location"),
    chat: t("tabs.chat"),
  } as const;

  return (
    <motion.div
      className={cn(
        "jb-page relative flex min-h-screen flex-col pb-24 md:pb-8",
      )}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22 }}
    >
      <div className="jb-page-inner flex flex-1 flex-col gap-5">
        {/* Header Spotlight Card */}
        <div className="jb-tier-card jb-tier-primary p-4 sm:p-6 relative">
          <div
            className={cn(
              "flex items-start justify-between gap-3",
              enabled && "flex-wrap",
            )}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-arena-info/35 bg-arena-info/12 text-arena-info">
                <Compass className="size-5.5" strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="jb-kicker text-arena-info">
                    {eventTypeLabel}
                  </span>
                  <span className="rounded border border-arena-info/30 bg-arena-info/15 px-1.5 py-0.5 text-[10px] arena-pilot:text-sm font-black uppercase leading-none text-arena-info">
                    {eventRecurrenceLabel}
                  </span>
                </div>
                <h1
                  className={cn(
                    "jb-title mt-1",
                    enabled ? "wrap-anywhere" : "truncate",
                  )}
                >
                  {event.title}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 gap-2">
              <Button
                type="button"
                aria-label={t("tabs.chat")}
                onClick={() => setActiveTab("chat")}
                className="press flex size-10 items-center justify-center rounded-xl border border-arena-border bg-arena-surface-el text-arena-text-sec transition-all hover:border-arena-primary/40 hover:bg-arena-surface-el hover:text-arena-primary"
              >
                <MessageSquare aria-hidden="true" size={16} />
              </Button>

              {canEdit && (
                <Button
                  type="button"
                  aria-label={tEvents("editInfo")}
                  onClick={() => setIsEditing(true)}
                  className="press flex size-10 items-center justify-center rounded-xl border border-arena-border bg-arena-surface-el text-arena-text-sec transition-all hover:border-arena-primary/40 hover:bg-arena-surface-el hover:text-arena-primary"
                >
                  <Settings2 aria-hidden="true" size={16} />
                </Button>
              )}
            </div>
          </div>

          <div
            className={cn(
              "mt-4 flex flex-wrap gap-x-5 gap-y-2 font-semibold text-arena-text-sec",
              enabled ? "text-base tabular-nums wrap-anywhere" : "text-xs",
            )}
          >
            <div className="flex items-center gap-1.5">
              <Calendar size={13} className="text-arena-primary/80" />
              <span>{formattedDate}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock size={13} className="text-arena-primary/80" />
              <span>{formattedTime}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin size={13} className="text-arena-primary/80" />
              <span>{event.location}</span>
            </div>
          </div>

          {enabled && (
            <PersonalResponse teamId={event.teamId} status={myStatus} />
          )}

          {/* Spots progress bar */}
          <div className="mt-4 rounded-[14px] border border-arena-border/80 bg-arena-bg/60 p-3.5 relative">
            <EventSpotsProgress
              filledSpots={filledSpots}
              totalSpots={totalSpots}
              label={t("spots")}
            />
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={val => setActiveTab(val as Tab)}
          className="jb-esports-panel flex flex-col flex-1 min-h-0"
        >
          {/* Tab selector */}
          <TabsList
            variant="line"
            className="flex h-auto w-full shrink-0 justify-center border-b border-dashed border-arena-border/80 bg-transparent px-4 py-0 rounded-none"
          >
            {TABS.map(tab => {
              const Icon = tab.icon;
              return (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="jb-font-esports group relative flex flex-1 items-center justify-center gap-1.5 rounded-none border-none py-3.5 text-xs font-extrabold uppercase tracking-wider text-arena-text-muted transition-all hover:text-arena-text-sec data-[state=active]:bg-transparent data-[state=active]:!text-arena-primary dark:data-[state=active]:bg-transparent after:bottom-0 after:h-[2.5px] after:bg-arena-primary after:shadow-[0_-2px_10px_rgba(124,255,79,0.45)]"
                >
                  <Icon
                    size={14}
                    className="text-arena-text-muted transition-colors group-data-[state=active]:!text-arena-primary"
                  />
                  {TAB_NAME[tab.id]}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {/* Tab content */}
          <TabsContent
            value="roster"
            className="flex-1 overflow-y-auto p-4 pb-24 outline-none focus-visible:outline-none focus-visible:ring-0 sm:p-6 md:pb-6"
          >
            <EventNoticeWall eventId={event.id} isManager={canManageNotices} />
            <EventRosterTab
              eventId={event.id}
              userId={userId}
              isManager={canEdit}
              priceCents={event.priceCents ?? 0}
              t={t}
            />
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

      {activeTab !== "chat" && (
        <EventActionBar
          myStatus={myStatus}
          actionLoading={actionLoading}
          actionError={actionError}
          onDismissError={() => setActionError(null)}
          onConfirm={handleConfirmAttendance}
          onCancel={handleCancelAttendance}
          onShare={() => setShareOpen(true)}
          t={t}
        />
      )}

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
                    onClick={() => setActiveTab("roster")}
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
