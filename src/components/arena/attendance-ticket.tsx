"use client";

import "./attendance-ticket.css";
import {
  Calendar,
  CalendarCheck,
  CircleCheck,
  CircleX,
  Clock,
  MapPin,
} from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { kickBall } from "@/components/arena/motion/field-motion";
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
import { LoadingStatus } from "@/components/ui/page-loader";
import { personalResponseLabel } from "@/lib/arena-personal-response";
import { lateCancellationFine } from "@/lib/event-time";
import { cn } from "@/lib/utils";

interface TicketProps {
  chatLocked?: boolean;
  event?: {
    startDate: Date | string;
    priceCents?: number;
    currency?: string;
    cancellationFineCents?: number;
  };
  status: string | null;
  waitlistPosition?: number | null;
  training?: boolean;
  full?: boolean;
  cancelled?: boolean;
  loading?: boolean;
  /** Heading level of the ticket title; use 2 when the page already has an h1. */
  titleLevel?: 1 | 2;
  onConfirm?: () => void;
  onDecline?: () => void;
}

const largeAction =
  "press flex min-h-16 w-full items-center justify-center rounded-arena-control px-3 py-2 font-display text-arena-heading font-extrabold uppercase leading-tight transition-colors disabled:opacity-60";
const largeSecondary = cn(
  largeAction,
  "border-2 border-arena-primary text-arena-primary hover:bg-green-500/10 dark:border-white dark:text-white",
);

type AttendanceTicketProps = TicketProps &
  (
    | {
        compact: true;
        title?: never;
        date?: never;
        time?: never;
        location?: never;
      }
    | {
        compact?: false;
        title: string;
        date: string;
        time: string;
        location: string;
      }
  );
export function AttendanceTicket({
  title,
  date,
  time,
  location,
  status,
  waitlistPosition,
  training,
  chatLocked,
  event,
  compact,
  full,
  cancelled,
  loading,
  titleLevel = 1,
  onConfirm,
  onDecline,
}: AttendanceTicketProps) {
  const TitleTag = titleLevel === 2 ? "h2" : "h1";
  const t = useTranslations("ticket");
  const c = useTranslations("callups");
  const workflow = useTranslations("callupWorkflow");
  const home = useTranslations("arenaHome");
  const athlete = useTranslations("athleteEventPublic");
  const action = compact
    ? "press w-full min-h-12 rounded-arena-control text-arena-section font-semibold disabled:opacity-60"
    : largeAction;
  const secondary = compact
    ? cn(
        action,
        "border border-arena-border bg-arena-surface text-arena-primary dark:border-arena-primary dark:bg-transparent",
      )
    : largeSecondary;
  const detail = useTranslations("arenaEventDetail");
  const response = personalResponseLabel(status);
  const confirmed = response === "presenceConfirmed";
  const waiting = response === "personal.waiting";
  const absent = response === "personal.absent";
  const answer = useRef<HTMLOutputElement>(null);
  const kick = useRef<DOMRect | null>(null);
  // The answer is already on screen when the ball leaves the button.
  useEffect(() => {
    const from = kick.current;
    if (!confirmed || !from) return;
    kick.current = null;
    kickBall(from, [
      document.querySelector('.fixture-field [data-self="true"]'),
      document.querySelector(".fixture-field .fixture-vacancy"),
      answer.current,
    ]);
  }, [confirmed]);
  const Icon = cancelled || absent ? CircleX : confirmed ? CircleCheck : Clock;
  const state = cancelled
    ? detail("actions.cancelled")
    : confirmed
      ? t("confirmed")
      : waiting
        ? waitlistPosition
          ? workflow("waitlistPosition", { position: waitlistPosition })
          : t("reserve")
        : absent
          ? t("absent")
          : t("pending");
  const declineButton = !absent && (
    <button
      type="button"
      className={secondary}
      disabled={loading}
      onClick={onDecline}
    >
      {t("decline")}
    </button>
  );
  return (
    <div
      className="@container w-full font-sans text-[#04114a] dark:text-white"
      aria-busy={loading}
    >
      {compact ? (
        <div className="fixture-answer">
          <output
            ref={answer}
            key={state}
            className={confirmed ? "motion-stamp" : undefined}
            data-state={confirmed ? "confirmed" : absent ? "absent" : "pending"}
          >
            <Icon size={17} aria-hidden />
            {state === t("pending") && status === "pending"
              ? home("pending")
              : state}
          </output>
          {chatLocked && <small>{c("chat")}</small>}
        </div>
      ) : (
        <div className="overflow-hidden rounded-arena-card border-[3px] border-arena-primary bg-[#fffcf4] text-[#041336] [mask-image:radial-gradient(circle_at_left_calc(100%_-_5.5rem),transparent_1rem,black_1.06rem),radial-gradient(circle_at_right_calc(100%_-_5.5rem),transparent_1rem,black_1.06rem)] [mask-composite:intersect]">
          <Image
            src="/images/ticket.webp"
            width={840}
            height={480}
            alt=""
            unoptimized
            className="aspect-[7/4] w-full object-cover"
          />
          <div className="px-[8%] pb-5 pt-2">
            <TitleTag className="mb-1 wrap-anywhere font-display text-arena-display font-extrabold uppercase leading-tight">
              {title}
            </TitleTag>
            <div className="divide-y divide-[#041336]/40 font-semibold text-arena-section leading-tight @sm:text-arena-section">
              {(
                [
                  [Calendar, date],
                  [Clock, time],
                  [MapPin, location],
                ] as const
              ).map(
                ([Glyph, value]) =>
                  value && (
                    <div
                      key={Glyph.displayName}
                      className="flex items-center gap-3 py-2 wrap-anywhere"
                    >
                      <Glyph
                        size={21}
                        aria-hidden="true"
                        className="shrink-0"
                      />
                      <span className="first-letter:uppercase">{value}</span>
                    </div>
                  ),
              )}
            </div>
          </div>
          <output
            ref={answer}
            className={cn(
              "mx-auto flex min-h-[5.5rem] items-center justify-center gap-3 border-t-4 border-dotted border-[#00632d] px-5 py-3 text-center font-display text-arena-heading font-extrabold uppercase leading-tight",
              cancelled || absent
                ? "bg-red-100"
                : confirmed
                  ? "bg-lime-100"
                  : "bg-amber-100/70",
            )}
          >
            <Icon
              key={state}
              aria-hidden="true"
              size={36}
              className={cn(
                "shrink-0 motion-safe:animate-in motion-safe:zoom-in-125",
                cancelled || absent
                  ? "text-red-700"
                  : confirmed
                    ? "text-green-700"
                    : "text-amber-700",
              )}
            />
            {state}
          </output>
        </div>
      )}
      {!cancelled && onConfirm && onDecline && (
        <div
          className={
            compact
              ? cn(
                  "fixture-actions",
                  !confirmed && !absent && !waiting && "fixture-pair",
                )
              : "mt-8 grid gap-4 text-center"
          }
        >
          {loading && <LoadingStatus className="justify-center" />}
          {confirmed || waiting ? (
            <AttendanceChange
              waiting={waiting}
              event={event}
              compact={compact}
              onDecline={onDecline}
            >
              <button type="button" disabled={loading} className={secondary}>
                {t("change")}
              </button>
            </AttendanceChange>
          ) : (
            <>
              {compact && declineButton}
              {!compact && (
                <p className="font-display text-arena-display font-extrabold uppercase">
                  {t(training ? "askTraining" : "askEvent")}
                </p>
              )}
              <button
                type="button"
                className={cn(
                  action,
                  compact
                    ? "bg-arena-primary text-arena-on-primary"
                    : "bg-arena-primary text-arena-on-primary hover:bg-arena-primary/90",
                )}
                disabled={loading}
                onClick={event => {
                  kick.current = event.currentTarget.getBoundingClientRect();
                  onConfirm();
                }}
              >
                {full ? athlete("joinWaitlist") : t("confirm")}
              </button>
              {!compact && declineButton}{" "}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function AttendanceChange({
  children,
  waiting = false,
  event,
  compact = false,
  onDecline,
}: Pick<TicketProps, "event" | "onDecline"> & {
  children: React.ReactElement;
  waiting?: boolean;
  compact?: boolean;
}) {
  const c = useTranslations("callups");
  const detail = useTranslations("arenaEventDetail");
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent className="max-h-[90dvh] grid-cols-1 overflow-y-auto rounded-arena-card border-arena-border bg-arena-surface p-5 shadow-2xl sm:p-6">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-arena-text">
            {waiting ? c("leaveTitle") : detail("actions.cancelConfirm.title")}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-arena-text-sec">
            {waiting
              ? c("leaveBody")
              : event?.priceCents === 0
                ? c("releaseFree")
                : compact
                  ? c("release")
                  : detail("actions.cancelConfirm.description")}
            {event && !waiting && <CancellationFine event={event} />}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-3">
          <AlertDialogCancel className="press h-auto min-h-11 whitespace-normal border-arena-border bg-transparent text-arena-text hover:bg-arena-surface-el">
            {waiting ? c("stay") : detail("actions.cancelConfirm.keep")}
          </AlertDialogCancel>
          <AlertDialogAction
            className="press h-auto min-h-11 whitespace-normal bg-red-700 text-white hover:bg-red-800"
            onClick={onDecline}
          >
            {waiting ? c("leave") : detail("actions.cancelConfirm.action")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CancellationFine({
  event,
}: {
  event: NonNullable<TicketProps["event"]>;
}) {
  const locale = useLocale();
  const c = useTranslations("callups");
  const fine = lateCancellationFine(
    event.startDate,
    "confirmed",
    event.cancellationFineCents,
  );
  if (!event.cancellationFineCents) return null;
  return (
    <strong
      className={cn(
        "mt-3 block",
        fine === null ? "text-arena-text" : "text-arena-danger",
      )}
    >
      {c(fine === null ? "fineRule" : "fine", {
        amount: new Intl.NumberFormat(locale === "pt" ? "pt-PT" : locale, {
          style: "currency",
          currency: event.currency || "EUR",
        }).format(event.cancellationFineCents / 100),
      })}
    </strong>
  );
}

export function EndedAttendance({
  status,
  loading,
  onDecline,
  error,
}: Pick<TicketProps, "status" | "loading" | "onDecline"> & {
  error?: string | null;
}) {
  const c = useTranslations("callups");
  const t = useTranslations("ticket");
  const pending = status === "pending" || status === "invited";
  const response = personalResponseLabel(status);
  return (
    <div
      className="my-3 flex flex-wrap items-center gap-3 rounded-arena-card border border-arena-border bg-arena-surface px-4 py-3 text-arena-text motion-safe:animate-in motion-safe:fade-in"
      aria-busy={loading}
    >
      <CalendarCheck
        size={23}
        aria-hidden
        className="shrink-0 text-arena-text-sec"
      />
      <output className="min-w-0 flex-1 basis-40">
        <span className="block text-arena-section font-extrabold leading-tight">
          {c("ended")}
        </span>
        {(!error || response !== "personal.pending") && (
          <span className="mt-1 block text-arena-body leading-snug text-arena-text-sec">
            {response === "presenceConfirmed"
              ? t("confirmed")
              : response === "personal.waiting"
                ? t("reserve")
                : response === "personal.absent"
                  ? t("absent")
                  : c("confirmationsClosed")}
          </span>
        )}
      </output>
      {pending && onDecline && (
        <button
          type="button"
          className="press min-h-11 grow rounded-arena-control border border-arena-border bg-arena-bg px-4 py-2 text-arena-body font-bold disabled:opacity-60 sm:grow-0"
          disabled={loading}
          onClick={onDecline}
        >
          {t("decline")}
        </button>
      )}
      {error && (
        <p
          className="w-full text-arena-body font-semibold text-arena-danger"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}
