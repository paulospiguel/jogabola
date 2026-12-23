"use client";

import { Banknote, Check, X } from "lucide-react";
import Link from "next/link";
import type { useTranslations } from "next-intl";
import { LoadingStatus } from "@/components/ui/page-loader";

import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { cn } from "@/lib/utils";
import { eventAuthHref } from "../_utils/event-auth-href";

interface AthleteEventRsvpBarProps {
  eventId: number;
  eventSlug?: string | null;
  userId: string;
  myStatus: string | null;
  isCancelled: boolean;
  isFull: boolean;
  canResumePayment: boolean;
  actionLoading: boolean;
  actionError: string;
  onConfirm: () => void;
  onCancel: () => void;
  onResumePayment: () => void;
  t: ReturnType<typeof useTranslations<"athleteEventPublic">>;
}

export function AthleteEventRsvpBar({
  eventId,
  eventSlug,
  userId,
  myStatus,
  isCancelled,
  isFull,
  canResumePayment,
  actionLoading,
  actionError,
  onConfirm,
  onResumePayment,
  t,
}: AthleteEventRsvpBarProps) {
  return (
    <div
      className="sticky bottom-0 z-20 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4"
      style={{
        background:
          "linear-gradient(0deg, var(--color-arena-bg) 65%, transparent)",
      }}
    >
      <div className="mx-auto w-full max-w-3xl">
        {actionError && (
          <div
            role="alert"
            className="mb-2 rounded-[12px] border border-arena-danger/25 bg-arena-danger/10 px-3 py-2 text-center text-[12px] arena-pilot:text-base font-semibold text-arena-danger"
          >
            {actionError}
          </div>
        )}

        {actionLoading && (
          <LoadingStatus className="mb-2 flex justify-center" />
        )}

        {myStatus === ATTENDANCE_STATUS.CONFIRMED ? (
          <div className="flex flex-col gap-2">
            {canResumePayment && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={onResumePayment}
                className="press flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-arena-primary text-[15px] arena-pilot:text-base font-bold text-arena-on-primary shadow-[0_0_24px_color-mix(in_srgb,var(--color-arena-primary)_22%,transparent)] transition-all hover:bg-arena-primary/90 disabled:opacity-60"
              >
                <Banknote size={18} />
                {t("payNow")}
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={actionLoading || isCancelled}
              onClick={onConfirm}
              className={cn(
                "press flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl text-[15px] arena-pilot:text-base font-bold transition-all disabled:opacity-60",
                isCancelled
                  ? "border border-arena-danger/30 bg-arena-danger/10 text-arena-danger"
                  : isFull
                    ? "border border-arena-info bg-arena-info text-arena-on-primary hover:bg-arena-info/90 arena-pilot:border-arena-primary arena-pilot:bg-arena-primary arena-pilot:text-arena-on-primary"
                    : "bg-arena-primary text-arena-on-primary shadow-[0_0_24px_color-mix(in_srgb,var(--color-arena-primary)_22%,transparent)] hover:bg-arena-primary/90",
              )}
            >
              {isCancelled ? (
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Check size={18} strokeWidth={2} aria-hidden="true" />
              )}
              {isCancelled
                ? t("eventCancelledAction")
                : isFull
                  ? t("joinWaitlist")
                  : t("confirmPresence")}
            </button>

            {!userId && !isCancelled && (
              <p className="pt-0.5 text-center text-[12px] arena-pilot:text-base text-arena-text-sec">
                {t("hasAccount")}{" "}
                <Link
                  href={eventAuthHref({ eventId, eventSlug })}
                  className="press inline-flex min-h-11 items-center font-bold text-arena-primary underline underline-offset-2 transition-colors hover:text-arena-primary/80"
                >
                  {t("login")}
                </Link>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
