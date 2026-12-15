"use client";

import { motion } from "framer-motion";
import { Check, Loader2, Share, Timer, X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { JbBadge } from "@/components/arena/badge";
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
import { Button } from "@/components/ui/button";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { cn } from "@/lib/utils";

interface EventActionBarProps {
  myStatus: string | null;
  actionLoading: boolean;
  actionError?: string | null;
  onDismissError?: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  onShare: () => void;
  t: ReturnType<typeof useTranslations<"arenaEventDetail">>;
}

export function EventActionBar({
  myStatus,
  actionLoading,
  actionError,
  onDismissError,
  onConfirm,
  onCancel,
  onShare,
  t,
}: EventActionBarProps) {
  const tCommon = useTranslations("common");
  const isConfirmed = myStatus === ATTENDANCE_STATUS.CONFIRMED;
  const isReserve = myStatus === ATTENDANCE_STATUS.RESERVE;
  const hasAttendance = isConfirmed || isReserve;

  return (
    <motion.div
      className="fixed right-0 bottom-[calc(74px+env(safe-area-inset-bottom,0px))] left-0 z-40 flex flex-col gap-2 bg-[linear-gradient(0deg,var(--color-arena-bg)_60%,transparent)] px-5 pt-2 pb-3.5 md:sticky md:right-auto md:bottom-4 md:left-auto md:mt-2 md:rounded-2xl md:border md:border-arena-border md:bg-arena-surface/95 md:bg-none md:px-4 md:py-3 md:shadow-xl md:backdrop-blur-md"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: 0.1 }}
    >
      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-xl border border-arena-danger/35 bg-arena-danger/15 px-3 py-2 text-xs font-semibold text-arena-danger"
        >
          <span>{actionError}</span>
          {onDismissError && (
            <button
              type="button"
              onClick={onDismissError}
              aria-label={tCommon("close")}
              className="-my-1 -mr-1 flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-arena-danger/20"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <Button
          type="button"
          onClick={onShare}
          variant="outline"
          aria-label={t("shareSheet.title")}
          className="press flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-arena-border bg-arena-surface hover:bg-arena-surface-el"
        >
          <Share
            aria-hidden="true"
            className="h-5 w-5 text-arena-text-sec"
            strokeWidth={1.8}
          />
        </Button>

        <Link
          href="/timer"
          aria-label={t("actions.timer")}
          className="press flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-arena-border bg-arena-surface no-underline hover:bg-arena-surface-el"
        >
          <Timer
            aria-hidden="true"
            className="h-5 w-5 text-arena-text-sec"
            strokeWidth={1.8}
          />
        </Link>

        {isReserve && (
          <span className="shrink-0">
            <JbBadge status={ATTENDANCE_STATUS.RESERVE} />
          </span>
        )}

        {hasAttendance ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                disabled={actionLoading}
                className="h-12 flex-1 gap-2 rounded-xl border border-arena-danger/25 bg-arena-danger/10 text-sm font-extrabold text-arena-danger transition-all hover:bg-arena-danger/15"
              >
                {actionLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <X className="h-4.5 w-4.5" strokeWidth={2.5} />
                    {t("actions.cancel")}
                  </>
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="border-arena-border bg-arena-surface shadow-2xl">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-arena-text">
                  {t("actions.cancelConfirm.title")}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-arena-text-sec">
                  {t("actions.cancelConfirm.description")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className="flex-row gap-3">
                <AlertDialogCancel className="mt-0 flex-1 border-arena-border bg-transparent text-arena-text hover:bg-arena-surface-el">
                  {t("actions.cancelConfirm.keep")}
                </AlertDialogCancel>
                <AlertDialogAction
                  className="flex-1 bg-arena-danger text-white hover:bg-arena-danger/90"
                  onClick={onCancel}
                >
                  {t("actions.cancelConfirm.action")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <Button
            type="button"
            onClick={onConfirm}
            disabled={actionLoading}
            className={cn(
              "h-12 flex-1 gap-2 rounded-xl text-sm font-extrabold shadow-[0_0_24px_rgba(124,255,79,0.22)] arena-light:shadow-none transition-all",
              "bg-arena-primary text-arena-on-primary hover:bg-arena-primary/95",
            )}
          >
            {actionLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Check className="h-4.5 w-4.5" strokeWidth={2.8} />
                {t("actions.confirm")}
              </>
            )}
          </Button>
        )}
      </div>
    </motion.div>
  );
}
