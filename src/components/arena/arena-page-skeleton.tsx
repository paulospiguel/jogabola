"use client";

import { CalendarDays, MapPin } from "lucide-react";
import { LoadingStatus } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const ROWS = [0, 1, 2, 3, 4];

interface ArenaPageSkeletonProps {
  /** `matches` mirrors the match cards of the calendar and events lists. */
  variant?: "list" | "matches";
}

/**
 * Structural placeholder for arena sub-pages while their server component
 * streams in. Renders inline inside <main> so the sidebar, top bar and bottom
 * nav (rendered by the arena layout) stay mounted.
 */
export function ArenaPageSkeleton({
  variant = "list",
}: ArenaPageSkeletonProps) {
  const isMatches = variant === "matches";

  return (
    <div className="jb-page">
      <div
        className={cn(
          "jb-page-inner",
          isMatches && "mx-auto max-w-2xl lg:max-w-3xl",
        )}
      >
        <header className="jb-topbar">
          <div className="flex flex-col gap-2" aria-hidden="true">
            <Skeleton className="h-3 w-24 rounded-full" />
            <Skeleton className="h-6 w-40 rounded-arena-control" />
          </div>
          <LoadingStatus />
        </header>
        <div className="mt-4 flex flex-col gap-3" aria-hidden="true">
          {ROWS.map(row => (
            <div
              key={`arena-skeleton-row-${row}`}
              className="jb-card flex items-center gap-4 p-4"
            >
              <div className="min-w-0 flex-1 space-y-2.5">
                <Skeleton className="h-4 w-4/5 rounded-full" />
                <div className="flex items-center gap-2">
                  {isMatches && (
                    <CalendarDays className="size-4 text-arena-text-muted" />
                  )}
                  <Skeleton className="h-3 w-2/5 rounded-full" />
                </div>
                <div className="flex items-center gap-2">
                  {isMatches && (
                    <MapPin className="size-4 text-arena-text-muted" />
                  )}
                  <Skeleton className="h-3 w-1/2 rounded-full" />
                </div>
              </div>
              {isMatches && <PitchPlaceholder />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PitchPlaceholder() {
  return (
    <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-arena-control bg-arena-surface-el">
      <svg
        viewBox="0 0 64 44"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="h-11 w-16 text-arena-text-muted/50"
        aria-hidden="true"
      >
        <rect x="1" y="1" width="62" height="42" rx="3" />
        <path d="M32 1v42M1 12h9v20H1M63 12h-9v20h9" />
        <circle cx="32" cy="22" r="7" />
      </svg>
    </div>
  );
}
