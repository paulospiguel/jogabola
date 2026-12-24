"use client";

import { Calendar, CircleCheck, CircleX, Clock, MapPin } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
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
import { cn } from "@/lib/utils";

interface TicketProps {
  status: string | null;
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
  "press flex min-h-16 w-full items-center justify-center rounded-xl px-3 py-2 font-display text-[clamp(1.25rem,7cqw,1.875rem)] font-extrabold uppercase leading-tight transition-colors disabled:opacity-60";
const largeSecondary = cn(
  largeAction,
  "border-2 border-[#006a30] text-[#006a30] hover:bg-green-500/10 dark:border-white dark:text-white",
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
  training,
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
  const athlete = useTranslations("athleteEventPublic");
  const action = compact
    ? "press w-full min-h-12 rounded-xl text-base font-semibold disabled:opacity-60"
    : largeAction;
  const secondary = compact
    ? cn(
        action,
        "border border-arena-border bg-arena-surface text-[#14532d] dark:border-arena-primary dark:bg-transparent dark:text-arena-primary",
      )
    : largeSecondary;
  const detail = useTranslations("arenaEventDetail");
  const response = personalResponseLabel(status);
  const confirmed = response === "presenceConfirmed";
  const waiting = response === "personal.waiting";
  const absent = response === "personal.absent";
  const Icon = cancelled || absent ? CircleX : confirmed ? CircleCheck : Clock;
  const state = cancelled
    ? detail("actions.cancelled")
    : confirmed
      ? t("confirmed")
      : waiting
        ? t("reserve")
        : absent
          ? t("absent")
          : t("pending");
  return (
    <div
      className="@container w-full font-sans text-[#04114a] dark:text-white"
      aria-busy={loading}
    >
      {compact ? (
        <output
          className={cn(
            "mx-auto block w-fit rounded-md px-2 py-1 text-sm font-medium",
            cancelled || absent
              ? "bg-red-100 text-red-950"
              : confirmed
                ? "bg-green-100 text-green-950"
                : waiting
                  ? "bg-amber-100 text-amber-950"
                  : "bg-[#f1f5bd] text-[#3f4a0c]",
          )}
        >
          {state}
        </output>
      ) : (
        <div className="overflow-hidden rounded-[1.25rem] border-[3px] border-[#008534] bg-[#fffcf4] text-[#041336] dark:border-[#c6ff00] [mask-image:radial-gradient(circle_at_left_calc(100%_-_5.5rem),transparent_1rem,black_1.06rem),radial-gradient(circle_at_right_calc(100%_-_5.5rem),transparent_1rem,black_1.06rem)] [mask-composite:intersect]">
          <Image
            src="/images/ticket.webp"
            width={840}
            height={480}
            alt=""
            unoptimized
            className="aspect-[7/4] w-full object-cover"
          />
          <div className="px-[8%] pb-5 pt-2">
            <TitleTag className="mb-1 wrap-anywhere font-display text-[clamp(1.875rem,12cqw,3.25rem)] font-extrabold uppercase leading-tight">
              {title}
            </TitleTag>
            <div className="divide-y divide-[#041336]/40 font-semibold text-base leading-tight @sm:text-xl">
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
            className={cn(
              "mx-auto flex min-h-[5.5rem] items-center justify-center gap-3 border-t-4 border-dotted border-[#00632d] px-5 py-3 text-center font-display text-[clamp(1.25rem,7cqw,2rem)] font-extrabold uppercase leading-tight",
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
              ? "mt-2 grid gap-2 text-center"
              : "mt-8 grid gap-4 text-center"
          }
        >
          {loading && <LoadingStatus className="justify-center" />}
          {confirmed || waiting ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button type="button" disabled={loading} className={secondary}>
                  {t("change")}
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent className="border-arena-border bg-arena-surface shadow-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-arena-text">
                    {detail("actions.cancelConfirm.title")}
                  </AlertDialogTitle>
                  <AlertDialogDescription className="text-arena-text-sec">
                    {detail("actions.cancelConfirm.description")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-3">
                  <AlertDialogCancel className="border-arena-border bg-transparent text-arena-text hover:bg-arena-surface-el">
                    {detail("actions.cancelConfirm.keep")}
                  </AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-700 text-white hover:bg-red-800"
                    onClick={onDecline}
                  >
                    {detail("actions.cancelConfirm.action")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <>
              {!compact && (
                <p className="font-display text-[clamp(1.5rem,9cqw,2.5rem)] font-extrabold uppercase">
                  {t(training ? "askTraining" : "askEvent")}
                </p>
              )}
              <button
                type="button"
                className={cn(
                  action,
                  compact
                    ? "bg-[#14532d] text-white dark:bg-arena-primary dark:text-arena-on-primary"
                    : "bg-[#006a30] text-white hover:bg-[#005525] dark:bg-[#c6ff00] dark:text-[#04114a] dark:hover:bg-lime-300",
                )}
                disabled={loading}
                onClick={onConfirm}
              >
                {full ? athlete("joinWaitlist") : t("confirm")}
              </button>
              {!absent && (
                <button
                  type="button"
                  className={secondary}
                  disabled={loading}
                  onClick={onDecline}
                >
                  {t("decline")}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
