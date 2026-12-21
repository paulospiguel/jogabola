"use client";

import {
  Banknote,
  Calendar,
  Check,
  Clock,
  MapPin,
  Share as ShareIcon,
  Trophy,
} from "lucide-react";
import type { useTranslations } from "next-intl";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Loader } from "@/components/ui/loader";
import { Progress } from "@/components/ui/progress";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { EVENT_STATUS } from "@/constants/event-status";
import type { EventOrganizerInfo } from "@/db/queries/events";
import { personalResponseLabel } from "@/lib/arena-personal-response";
import { isSettledPaymentStatus } from "@/lib/payment-status";
import { cn, formatDate, formatTime } from "@/lib/utils";
import { useArenaTheme } from "@/providers/arena-theme";
import { AthleteEventOrganizer } from "./athlete-event-organizer";
import { CountdownTimer } from "./countdown-timer";

type T = ReturnType<typeof useTranslations<"athleteEventPublic">>;

interface AttendanceBarProps {
  confirmed: number;
  total: number;
  t: T;
}

function AttendanceBar({ confirmed, total, t }: AttendanceBarProps) {
  const pct = Math.min(Math.round((confirmed / total) * 100), 100);
  const isFull = confirmed >= total;
  const isAlmostFull = !isFull && pct >= 80;

  return (
    <div className="rounded-2xl border border-arena-border/70 bg-arena-surface/80 p-4">
      <Field className="gap-2">
        <div className="flex items-center justify-between">
          <FieldLabel className="text-[11px] arena-pilot:text-sm font-semibold uppercase tracking-wider text-arena-text-muted">
            {t("slots")}
          </FieldLabel>
          <FieldDescription
            className={cn(
              "text-xs arena-pilot:text-base font-bold tabular-nums",
              isFull
                ? "text-arena-danger"
                : isAlmostFull
                  ? "text-arena-warning"
                  : "text-arena-success",
            )}
          >
            {confirmed} / {total}
          </FieldDescription>
        </div>
        <Progress
          value={pct}
          className={cn(
            "h-2",
            isFull
              ? "[&>[data-slot=progress-indicator]]:bg-arena-danger"
              : isAlmostFull
                ? "[&>[data-slot=progress-indicator]]:bg-arena-warning"
                : "[&>[data-slot=progress-indicator]]:bg-arena-success",
          )}
        />
        {isFull && (
          <p className="mt-0.5 text-center text-[11px] arena-pilot:text-sm font-semibold text-arena-danger">
            {t("slotsFull")}
          </p>
        )}
      </Field>
    </div>
  );
}

function StatusBadge({
  status,
  onMedia = false,
  t,
}: {
  status: string;
  onMedia?: boolean;
  t: T;
}) {
  const map: Record<
    string,
    { key: string; color: string; mediaColor: string }
  > = {
    scheduled: {
      key: "scheduled",
      color: "text-arena-info border-arena-info/30 bg-arena-info/10",
      mediaColor: "text-sky-200 border-sky-300/35 bg-black/45 backdrop-blur-md",
    },
    ongoing: {
      key: "ongoing",
      color: "text-arena-success border-arena-success/30 bg-arena-success/10",
      mediaColor:
        "text-emerald-200 border-emerald-300/35 bg-black/45 backdrop-blur-md",
    },
    completed: {
      key: "completed",
      color: "text-arena-text-muted border-arena-border bg-arena-surface",
      mediaColor: "text-white/85 border-white/25 bg-black/45 backdrop-blur-md",
    },
    cancelled: {
      key: "cancelled",
      color: "text-arena-danger border-arena-danger/30 bg-arena-danger/10",
      mediaColor: "text-red-200 border-red-300/35 bg-black/45 backdrop-blur-md",
    },
  };
  const s = map[status] ?? map.scheduled;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] arena-pilot:text-xs font-bold uppercase tracking-wider",
        onMedia ? s.mediaColor : s.color,
      )}
    >
      {t(`status.${s.key}`)}
    </span>
  );
}

export function EventShareButton({
  eventTitle,
  onMedia = false,
  t,
}: {
  eventTitle: string;
  onMedia?: boolean;
  t: T;
}) {
  const [copied, setCopied] = useState(false);

  function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: eventTitle, url });
    } else {
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className={cn(
        "press flex size-11 shrink-0 items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arena-primary",
        onMedia
          ? "border-white/20 bg-black/45 text-white backdrop-blur-md hover:bg-black/65"
          : "border-arena-border/60 bg-arena-surface/70 text-arena-text-sec hover:border-arena-border hover:bg-arena-surface-el hover:text-arena-text",
      )}
      aria-label={t("share")}
    >
      {copied ? (
        <Check
          size={18}
          strokeWidth={2}
          className={onMedia ? "text-emerald-300" : "text-arena-primary"}
          aria-hidden="true"
        />
      ) : (
        <ShareIcon size={18} color="currentColor" aria-hidden="true" />
      )}
    </button>
  );
}

interface AthleteEventHeaderProps {
  event: {
    id: number;
    title: string;
    type: string;
    location: string;
    startDate: Date;
    status: string;
    priceCents: number;
    currency: string;
    coverImageUrl?: string | null;
    rosterOnly?: boolean | null;
    maxParticipants?: string | null;
  };
  confirmedCount: number;
  myStatus: string | null;
  userName: string;
  isLoading: boolean;
  t: T;
}

export function AthleteEventHeader({
  event,
  t,
}: Pick<AthleteEventHeaderProps, "event" | "t">) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-end px-4">
      <EventShareButton eventTitle={event.title} t={t} />
    </header>
  );
}

interface AthleteEventHeroProps {
  teamName?: string;
  organizer?: EventOrganizerInfo | null;
  event: {
    id: number;
    title: string;
    type: string;
    location: string;
    startDate: Date;
    status: string;
    priceCents: number;
    currency: string;
    coverImageUrl?: string | null;
    rosterOnly?: boolean | null;
    maxParticipants?: string | null;
  };
  confirmedCount: number;
  myStatus: string | null;
  myPaymentStatus?: string | null;
  userName: string;
  isLoading: boolean;
  onCancel?: () => void;
  isCancelling?: boolean;
  t: T;
}

export function AthleteEventHero({
  teamName,
  organizer,
  event,
  confirmedCount,
  myStatus,
  myPaymentStatus,
  userName,
  isLoading,
  onCancel,
  isCancelling = false,
  t,
}: AthleteEventHeroProps) {
  const { enabled } = useArenaTheme();
  const [coverError, setCoverError] = useState(false);

  const isGame =
    event.type === "match" ||
    event.type === "game" ||
    event.type === "challenge";
  const isCancelled =
    event.status === EVENT_STATUS.CANCELLED || event.status === "canceled";
  const isRosterOnly = event.rosterOnly ?? false;
  const total = Number(event.maxParticipants) || 14;
  const hasCover = Boolean(event.coverImageUrl && !coverError);
  const hasPrice = event.priceCents > 0;

  return (
    <div className="border-b border-arena-border/60 pb-5">
      {/* Cover banner (when uploaded during creation) */}
      {hasCover && event.coverImageUrl ? (
        <div className="relative mb-4 overflow-hidden bg-arena-surface sm:mt-4 sm:rounded-2xl sm:border sm:border-arena-border/60">
          {/* biome-ignore lint/performance/noImgElement: dynamic user-uploaded event cover */}
          <img
            src={event.coverImageUrl}
            alt={t("coverAlt", { title: event.title })}
            onError={() => setCoverError(true)}
            className="h-52 w-full object-cover sm:h-64"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/15" />

          <div className="absolute right-3 top-3">
            <EventShareButton eventTitle={event.title} onMedia t={t} />
          </div>

          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] arena-pilot:text-xs font-bold uppercase tracking-[0.16em] backdrop-blur-md",
                  isGame
                    ? "border-arena-primary/40 bg-black/50 text-arena-primary"
                    : "border-sky-300/40 bg-black/50 text-sky-200",
                )}
              >
                <Trophy size={11} strokeWidth={2.2} aria-hidden="true" />
                {isGame ? t("type.game") : t("type.training")}
              </span>
              <StatusBadge status={event.status} onMedia t={t} />
            </div>
            <h1 className="text-[22px] font-extrabold leading-tight tracking-tight text-white drop-shadow-sm sm:text-2xl wrap-anywhere">
              {event.title}
            </h1>
          </div>
        </div>
      ) : (
        /* Title row without cover */
        <div className="mb-4 flex items-start gap-3 px-4 pt-5 sm:px-0">
          <div
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-2xl border",
              isGame
                ? "border-arena-primary/30 bg-arena-primary/10"
                : "border-arena-info/30 bg-arena-info/10",
            )}
          >
            <Trophy
              size={22}
              className={isGame ? "text-arena-primary" : "text-arena-info"}
              aria-hidden="true"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "text-[10px] arena-pilot:text-xs font-bold uppercase tracking-[0.18em]",
                  isGame ? "text-arena-primary" : "text-arena-info",
                )}
              >
                {isGame ? t("type.game") : t("type.training")}
              </span>
              <StatusBadge status={event.status} t={t} />
            </div>
            <h1
              className={cn(
                "text-[21px] font-extrabold leading-tight tracking-tight text-arena-text sm:text-2xl wrap-anywhere",
                enabled && "text-2xl",
              )}
            >
              {event.title}
            </h1>
          </div>
          <EventShareButton eventTitle={event.title} t={t} />
        </div>
      )}

      <div className="px-4 sm:px-0">
        {/* Organizer info */}
        <AthleteEventOrganizer
          organizer={organizer ?? null}
          teamName={teamName}
          t={t}
        />

        {enabled && !isCancelled && (
          <output className="mb-4 block text-base font-semibold text-arena-text">
            {t(personalResponseLabel(myStatus))}
          </output>
        )}

        {!enabled && (
          <div className="mb-4 flex flex-col items-center justify-center rounded-2xl border border-arena-border/60 bg-arena-surface/70 px-3 py-4">
            <div className="mb-3 flex items-center gap-2">
              <div className="size-1.5 animate-pulse rounded-full bg-arena-primary" />
              <p className="text-[10px] arena-pilot:text-xs font-black uppercase tracking-[0.22em] text-arena-text-muted">
                {t("countdown")}
              </p>
            </div>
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
          </div>
        )}

        {/* Responsive Info Bento Grid */}
        <div className="mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div
            className={cn(
              "flex items-center gap-3 rounded-2xl border border-arena-border/60 bg-arena-surface/75 px-3.5 py-3",
              !hasPrice && "sm:col-span-2",
            )}
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-arena-border bg-arena-bg text-arena-primary">
              <Calendar size={15} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] arena-pilot:text-xs font-semibold uppercase tracking-wider text-arena-text-muted">
                {t("labels.date")}
              </p>
              <p className="text-sm arena-pilot:text-base font-bold text-arena-text">
                {formatDate(event.startDate)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl border border-arena-border/60 bg-arena-bg/70 px-2.5 py-1.5">
              <Clock
                size={13}
                className="text-arena-text-muted"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="text-xs arena-pilot:text-sm font-bold tabular-nums text-arena-text">
                {formatTime(event.startDate)}
              </span>
            </div>
          </div>

          {hasPrice && (
            <div className="flex items-center gap-3 rounded-2xl border border-arena-warning/25 bg-arena-warning/5 px-3.5 py-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-arena-warning/30 bg-arena-warning/10 text-arena-warning">
                <Banknote size={15} strokeWidth={2} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] arena-pilot:text-xs font-semibold uppercase tracking-wider text-arena-text-muted">
                  {t("labels.price")}
                </p>
                <p className="text-sm arena-pilot:text-base font-extrabold tabular-nums text-arena-warning">
                  {`${(event.priceCents / 100).toFixed(2).replace(".", ",")} ${event.currency}`}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 rounded-2xl border border-arena-border/60 bg-arena-surface/75 px-3.5 py-3 sm:col-span-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-arena-border bg-arena-bg text-arena-info">
              <MapPin size={15} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] arena-pilot:text-xs font-semibold uppercase tracking-wider text-arena-text-muted">
                {t("labels.location")}
              </p>
              <p className="text-sm arena-pilot:text-base font-bold wrap-anywhere text-arena-text">
                {event.location}
              </p>
            </div>
          </div>
        </div>

        {!isLoading && (
          <AttendanceBar confirmed={confirmedCount} total={total} t={t} />
        )}

        {isRosterOnly && (
          <div className="mt-3 rounded-2xl border border-arena-primary/25 bg-arena-primary/10 px-3.5 py-2.5 text-xs arena-pilot:text-sm font-semibold text-arena-primary">
            {t("rosterOnlyNotice")}
          </div>
        )}

        {myStatus === ATTENDANCE_STATUS.CONFIRMED && (
          <div className="mt-4 flex flex-col rounded-2xl border border-arena-border bg-arena-surface p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-arena-success/20 text-arena-success">
                <Check size={20} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="flex-1">
                <p className="text-sm arena-pilot:text-base font-bold text-arena-success">
                  {t("presenceConfirmed")}
                </p>
                <p className="text-xs arena-pilot:text-sm text-arena-text-muted">
                  {userName
                    ? t("greetingWithName", { name: userName })
                    : t("onConfirmedList")}
                </p>
              </div>
            </div>

            <div className="my-3 h-[1px] w-full bg-arena-border/50" />

            <div className="mb-1 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Banknote
                  size={14}
                  className="text-arena-text-muted"
                  aria-hidden="true"
                />
                <span className="text-xs arena-pilot:text-sm font-semibold text-arena-text-sec">
                  {t("paymentStatus") ?? "Pagamento"}
                </span>
              </div>
              {event.priceCents === 0 ? (
                <span className="text-xs arena-pilot:text-sm font-bold text-arena-text-muted">
                  {t("price.free")}
                </span>
              ) : isSettledPaymentStatus(myPaymentStatus) ? (
                <span className="flex items-center gap-1 rounded-md bg-arena-success/15 px-2 py-0.5 text-[11px] arena-pilot:text-sm font-bold text-arena-success">
                  <Check size={12} strokeWidth={2} aria-hidden="true" />
                  {t("paymentConfirmed") ?? "Confirmado"}
                </span>
              ) : (
                <span className="flex items-center gap-1 rounded-md bg-arena-warning/15 px-2 py-0.5 text-[11px] arena-pilot:text-sm font-bold text-arena-warning">
                  {t("paymentPending") ?? "Pendente"}
                </span>
              )}
            </div>

            {onCancel && (
              <div className="mt-4">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button
                      type="button"
                      disabled={isCancelling}
                      aria-busy={isCancelling}
                      className="press flex w-full items-center justify-center gap-2 rounded-xl bg-transparent py-2 text-xs arena-pilot:text-sm font-semibold text-arena-text-muted transition-colors hover:bg-arena-surface-el hover:text-arena-danger"
                    >
                      {isCancelling && <Loader />}
                      {t("cancelPresence")}
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="border-arena-border bg-arena-surface shadow-2xl">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-arena-text">
                        {t("cancelConfirm.title")}
                      </AlertDialogTitle>
                      <AlertDialogDescription className="text-arena-text-sec">
                        {t("cancelConfirm.description")}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="flex-row gap-3">
                      <AlertDialogCancel className="mt-0 flex-1 border-arena-border bg-transparent text-arena-text hover:bg-arena-surface-el">
                        {t("cancelConfirm.keep")}
                      </AlertDialogCancel>
                      <AlertDialogAction
                        className="flex-1 bg-arena-danger text-white hover:bg-arena-danger/90"
                        onClick={onCancel}
                      >
                        {t("cancelConfirm.action")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
