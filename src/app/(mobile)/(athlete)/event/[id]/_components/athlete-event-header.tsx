"use client";

import { Banknote, Check, Share as ShareIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { AttendanceChange } from "@/components/arena/attendance-ticket";
import { CallupTicket } from "@/components/arena/callup-ticket";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Loader } from "@/components/ui/loader";
import { Progress } from "@/components/ui/progress";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { EVENT_STATUS } from "@/constants/event-status";
import { PAYMENT_STATUS } from "@/constants/payments";
import type { EventOrganizerInfo } from "@/db/queries/events";
import { personalResponseLabel } from "@/lib/arena-personal-response";
import {
  isReviewPaymentStatus,
  isSettledPaymentStatus,
  resolvePaymentIntlLocale,
} from "@/lib/payment-status";
import { cn } from "@/lib/utils";
import { useArenaTheme } from "@/providers/arena-theme";
import { formatCurrency } from "../_utils/event-payment-display";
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

function StatusBadge({ status, t }: { status: string; t: T }) {
  const map: Record<string, { key: string; color: string }> = {
    scheduled: {
      key: "scheduled",
      color: "text-arena-info border-arena-info/30 bg-arena-info/10",
    },
    ongoing: {
      key: "ongoing",
      color: "text-arena-success border-arena-success/30 bg-arena-success/10",
    },
    completed: {
      key: "completed",
      color: "text-arena-text-muted border-arena-border bg-arena-surface",
    },
    cancelled: {
      key: "cancelled",
      color: "text-arena-danger border-arena-danger/30 bg-arena-danger/10",
    },
  };
  const s = map[status] ?? map.scheduled;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] arena-pilot:text-xs font-bold uppercase tracking-wider",
        s.color,
      )}
    >
      {t(`status.${s.key}`)}
    </span>
  );
}

export function EventShareButton({
  eventTitle,
  eventRef,
  t,
}: {
  eventTitle: string;
  eventRef: string;
  t: T;
}) {
  const [copied, setCopied] = useState(false);

  function handleShare() {
    const url = new URL(
      `/event/${encodeURIComponent(eventRef)}`,
      window.location.origin,
    ).href;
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
      className="press flex size-11 shrink-0 items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arena-primary border-arena-border/60 bg-arena-surface/70 text-arena-text-sec hover:border-arena-border hover:bg-arena-surface-el hover:text-arena-text"
      aria-label={t("share")}
    >
      {copied ? (
        <Check
          size={18}
          strokeWidth={2}
          className="text-arena-primary"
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
    slug: string;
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
      <EventShareButton eventTitle={event.title} eventRef={event.slug} t={t} />
    </header>
  );
}

interface AthleteEventHeroProps {
  endedNotice?: React.ReactNode;
  teamName?: string;
  organizer?: EventOrganizerInfo | null;
  event: {
    id: number;
    slug: string;
    title: string;
    type: string;
    location: string;
    startDate: Date;
    status: string;
    priceCents: number;
    currency: string;
    cancellationFineCents?: number;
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
  endedNotice,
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
  const ticket = useTranslations("ticket");
  const badge = useTranslations("arenaBadges");
  const callups = useTranslations("callups");
  const locale = useLocale();

  const isGame =
    event.type === "match" ||
    event.type === "game" ||
    event.type === "challenge";
  const isCancelled =
    event.status === EVENT_STATUS.CANCELLED || event.status === "canceled";
  const isRosterOnly = event.rosterOnly ?? false;
  const total = Number(event.maxParticipants) || 14;
  const hasPrice = event.priceCents > 0;
  const money = (cents: number) =>
    formatCurrency(cents, event.currency, resolvePaymentIntlLocale(locale));

  return (
    <div className="border-b border-arena-border/60 pb-5">
      {/* `.callups` provides the card's display font and tokens. */}
      <div className="px-4 pt-1 sm:px-0">
        <div className="mb-1 flex items-center justify-between">
          <h1 className="font-display text-2xl font-bold text-arena-text">
            {ticket("title")}
          </h1>
          <EventShareButton
            eventTitle={event.title}
            eventRef={event.slug}
            t={t}
          />
        </div>
        <div className="callups p-0!">
          <CallupTicket event={event} />
        </div>
        <div className="my-3 flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "text-[10px] arena-pilot:text-xs font-bold uppercase tracking-[0.18em]",
              isGame ? "text-arena-primary" : "text-arena-info",
            )}
          >
            {isGame ? t("type.game") : t("type.training")}
          </span>
          <StatusBadge
            status={endedNotice ? "completed" : event.status}
            t={t}
          />
        </div>
      </div>

      <div className="px-4 sm:px-0">
        {endedNotice}
        {/* Organizer info */}
        <AthleteEventOrganizer
          organizer={organizer ?? null}
          teamName={teamName}
          t={t}
        />

        {enabled && !endedNotice && !isCancelled && (
          <output className="mb-4 block text-base font-semibold text-arena-text">
            {t(personalResponseLabel(myStatus))}
          </output>
        )}

        {!enabled && !endedNotice && (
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

        {hasPrice && (
          <div className="mb-3 flex items-center gap-3 rounded-2xl border border-arena-warning/25 bg-arena-warning/5 px-3.5 py-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-arena-warning/30 bg-arena-warning/10 text-arena-warning">
              <Banknote size={15} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] arena-pilot:text-xs font-semibold uppercase tracking-wider text-arena-text-muted">
                {t("labels.price")}
              </p>
              <p className="text-sm arena-pilot:text-base font-extrabold tabular-nums text-arena-warning">
                {money(event.priceCents)}
              </p>
              {!!event.cancellationFineCents && (
                <p className="mt-1 text-arena-meta text-arena-text-sec">
                  {callups("fineRule", {
                    amount: money(event.cancellationFineCents),
                  })}
                </p>
              )}
            </div>
          </div>
        )}

        {!isLoading &&
          !endedNotice &&
          !isCancelled &&
          myStatus !== ATTENDANCE_STATUS.RESERVE &&
          myStatus !== ATTENDANCE_STATUS.CONFIRMED && (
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
                  {t("paymentStatus")}
                </span>
              </div>
              {event.priceCents === 0 ? (
                <span className="text-xs arena-pilot:text-sm font-bold text-arena-text-muted">
                  {t("price.free")}
                </span>
              ) : myPaymentStatus === PAYMENT_STATUS.REFUNDED ||
                myPaymentStatus === PAYMENT_STATUS.CREDITED ||
                isReviewPaymentStatus(myPaymentStatus) ? (
                <span className="text-sm font-bold text-arena-text">
                  {badge(
                    myPaymentStatus === PAYMENT_STATUS.REFUNDED
                      ? "refunded"
                      : myPaymentStatus === PAYMENT_STATUS.CREDITED
                        ? "credited"
                        : "validating",
                  )}
                </span>
              ) : isSettledPaymentStatus(myPaymentStatus) ? (
                <span className="flex items-center gap-1 rounded-md bg-arena-success/15 px-2 py-0.5 text-[11px] arena-pilot:text-sm font-bold text-arena-success">
                  <Check size={12} strokeWidth={2} aria-hidden="true" />
                  {t("paymentConfirmed")}
                </span>
              ) : (
                <span className="flex items-center gap-1 rounded-md bg-arena-warning/15 px-2 py-0.5 text-[11px] arena-pilot:text-sm font-bold text-arena-warning">
                  {t("paymentPending")}
                </span>
              )}
            </div>

            {onCancel && (
              <div className="mt-4">
                <AttendanceChange event={event} onDecline={onCancel}>
                  <button
                    type="button"
                    disabled={isCancelling}
                    aria-busy={isCancelling}
                    className="press flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-transparent py-2 text-sm font-semibold text-arena-text-sec transition-colors hover:bg-arena-surface-el hover:text-arena-danger"
                  >
                    {isCancelling && <Loader />}
                    {t("cancelPresence")}
                  </button>
                </AttendanceChange>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
