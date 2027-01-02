"use client";

import { Lock, SearchX } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import {
  ARENA_CONTROL_CLASS,
  ArenaField,
  ArenaFormAlert,
  buildFieldAria,
} from "@/components/arena/form-field";
import { ArenaQueryError } from "@/components/arena/query-state";
import { LoadingAnnouncement } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { isNotFoundCode } from "../_utils/club-action-error";

/** Static input styling shared by the club forms (Arena input spec). */
export const CLUB_INPUT_CLASS = ARENA_CONTROL_CLASS;

export const CLUB_LINK_BUTTON_CLASS =
  "btn-press inline-flex items-center justify-center gap-2 font-bold transition-transform duration-100 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arena-primary";

/** Framer Motion variants for list stagger (DESIGN.md rowStagger). */
export const CLUB_STAGGER = {
  container: { animate: { transition: { staggerChildren: 0.028 } } },
  item: {
    initial: { opacity: 0, y: 6 },
    animate: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.17, ease: [0.4, 0, 0.2, 1] as const },
    },
  },
};

interface ClubFieldProps {
  id?: string;
  label: string;
  error?: string;
  hint?: React.ReactNode;
  optional?: boolean;
  describedBy?: string;
  className?: string;
  children: React.ReactNode;
}

export function ClubField({
  id,
  label,
  error,
  hint,
  optional,
  describedBy,
  className,
  children,
}: ClubFieldProps) {
  const t = useTranslations("arenaClubCalendar.form");
  return (
    <ArenaField
      id={id}
      label={label}
      error={error}
      hint={hint}
      optionalLabel={optional ? t("optional") : undefined}
      describedBy={describedBy}
      className={className}
    >
      {children}
    </ArenaField>
  );
}

/** aria attributes linking an input to its error or hint text. */
export const fieldAria = buildFieldAria;

export const ClubFormAlert = ArenaFormAlert;

export function ClubSkeletonRows({
  rows = 4,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <LoadingAnnouncement />
      {Array.from({ length: rows }, (_, n) => n).map(row => (
        <div
          key={`club-skeleton-${row}`}
          aria-hidden="true"
          className="flex items-center gap-3 rounded-arena-card border border-arena-border bg-arena-surface px-3.5 py-3"
        >
          <Skeleton className="h-10 w-12 shrink-0" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-3.5 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface ClubQueryProblemProps {
  code: string | null;
  onRetry: () => void;
  isRetrying?: boolean;
  backHref?: string;
  retryLabel?: string;
}

/**
 * Renders the right state for a failed club read: "not found" (also used
 * for out-of-scope data, as the server answers both the same way),
 * "forbidden" or a retryable error.
 */
export function ClubQueryProblem({
  code,
  onRetry,
  isRetrying,
  backHref,
  retryLabel,
}: ClubQueryProblemProps) {
  const t = useTranslations("arenaClubCalendar.states");
  const entry = useTranslations("arenaClubCalendar.entry");
  const backAction = (
    <Link
      href={backHref ?? "/arena"}
      className={cn(
        CLUB_LINK_BUTTON_CLASS,
        "h-11 rounded-arena-control border border-arena-border bg-arena-surface px-4 text-arena-meta text-arena-text-sec hover:bg-arena-surface-el",
      )}
    >
      {backHref ? t("backToCalendar") : entry("backToDashboard")}
    </Link>
  );

  if (isNotFoundCode(code)) {
    return (
      <ArenaEmptyState
        icon={SearchX}
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
        action={backAction}
      />
    );
  }
  if (code === "FORBIDDEN" || code === "UNAUTHORIZED") {
    return (
      <ArenaEmptyState
        icon={Lock}
        title={t("forbiddenTitle")}
        description={t("forbiddenDescription")}
        action={backAction}
      />
    );
  }
  return (
    <ArenaQueryError
      title={t("errorTitle")}
      description={t("errorDescription")}
      retryLabel={retryLabel ?? t("retry")}
      onRetry={onRetry}
      isRetrying={isRetrying}
    />
  );
}
