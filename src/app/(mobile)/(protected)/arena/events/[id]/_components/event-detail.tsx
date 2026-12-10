"use client";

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
import { useState } from "react";
import {
  cancelUserAttendance,
  confirmUserAttendance,
  type EventRosterEntry,
} from "@/actions/attendance.actions";
import type { ChatMessage } from "@/actions/event-chat.actions";
import { EditEventSheet } from "@/components/arena/edit-event-sheet";
import { EventChatTab } from "@/components/arena/event-chat-tab";
import { ShareEventSheet } from "@/components/arena/share-event-sheet";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { useEventDetailChat } from "@/hooks/use-event-chat";
import { cn, formatTime } from "@/lib/utils";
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
    description?: string | null;
    transferRequiresProof?: boolean;
  };
  userId: string;
  canEdit?: boolean;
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
  mainRoster,
  canChat,
  initialChatMessages,
  initialMyStatus,
}: EventDetailProps) {
  const t = useTranslations("arenaEventDetail");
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
  const [shareOpen, setShareOpen] = useState(false);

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

  const handleConfirmAttendance = async () => {
    setActionLoading(true);
    try {
      const result = await confirmUserAttendance(event.id);
      if (result.success) {
        setMyStatus(ATTENDANCE_STATUS.CONFIRMED);
        router.refresh();
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelAttendance = async () => {
    setActionLoading(true);
    try {
      const result = await cancelUserAttendance(event.id);
      if (result.success) {
        setMyStatus(null);
        router.refresh();
      }
    } finally {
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
      className={cn("jb-page flex flex-col relative min-h-screen pb-20")}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22 }}
    >
      <div className="jb-page-inner flex flex-1 flex-col gap-5">
        {/* Header Spotlight Card */}
        <div className="jb-tier-card jb-tier-primary p-4 sm:p-6 relative">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-arena-info/35 bg-arena-info/12 text-arena-info">
                <Compass className="size-5.5" strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="jb-kicker text-arena-info">
                    {eventTypeLabel}
                  </span>
                  <span className="rounded border border-arena-info/30 bg-arena-info/15 px-1.5 py-0.5 text-[9px] font-black uppercase leading-none text-arena-info">
                    {eventRecurrenceLabel}
                  </span>
                </div>
                <h1 className="jb-title mt-1 truncate">{event.title}</h1>
              </div>
            </div>

            <div className="flex shrink-0 gap-2">
              <Button
                onClick={() => setActiveTab("chat")}
                className="press flex size-10 items-center justify-center rounded-xl border border-arena-border bg-arena-surface-el text-arena-text-sec transition-all hover:border-arena-primary/40 hover:bg-arena-surface-el hover:text-arena-primary"
              >
                <MessageSquare size={16} />
              </Button>

              {canEdit && (
                <Button
                  onClick={() => setIsEditing(true)}
                  className="press flex size-10 items-center justify-center rounded-xl border border-arena-border bg-arena-surface-el text-arena-text-sec transition-all hover:border-arena-primary/40 hover:bg-arena-surface-el hover:text-arena-primary"
                >
                  <Settings2 size={16} />
                </Button>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-arena-text-sec">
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
            className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 outline-none focus-visible:ring-0 focus-visible:outline-none"
          >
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
            className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 outline-none focus-visible:ring-0 focus-visible:outline-none"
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
            className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 outline-none focus-visible:ring-0 focus-visible:outline-none"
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

      <AnimatePresence>
        {activeTab === "chat" && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-[100] bg-arena-bg flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          >
            <style>{`
              #arena-bottom-nav {
                display: none !important;
              }
            `}</style>

            {/* Custom chat header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-arena-border bg-arena-surface shrink-0">
              <Button
                variant="ghost"
                onClick={() => setActiveTab("roster")}
                className="w-10 h-10 rounded-full text-arena-text-sec hover:text-arena-text hover:bg-arena-surface-el -ml-2 p-0 flex items-center justify-center shrink-0"
              >
                <ChevronLeft size={24} />
              </Button>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#00f0ff]/10 flex items-center justify-center border border-[#00f0ff]/20 shrink-0">
                  <MessageSquare className="w-5 h-5 text-[#00f0ff]" />
                </div>
                <div className="truncate">
                  <h2 className="text-[15px] font-bold text-arena-text truncate">
                    {event.title}
                  </h2>
                  <p className="text-[11px] text-arena-text-sec font-medium uppercase tracking-wider">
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
      </AnimatePresence>
    </motion.div>
  );
}
