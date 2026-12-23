import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { LoadingStatus } from "@/components/ui/page-loader";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { ViewMode } from "../_types/calendar-events";

interface CalendarControlsProps {
  ariaLabel: string;
  customRange: DateRange | undefined;
  eventCountLabel: string;
  isPending: boolean;
  navLabel: string;
  navigate: (direction: "prev" | "next") => void;
  noEventsLabel: string;
  onRangeChange: (range: DateRange | undefined) => void;
  onViewModeChange: (mode: ViewMode) => void;
  prevLabel: string;
  rangeOpen: boolean;
  rangePlaceholder: string;
  setRangeOpen: (open: boolean) => void;
  nextLabel: string;
  totalEvents: number;
  viewMode: ViewMode;
  viewOptions: Array<{ id: ViewMode; label: string }>;
}

export function CalendarControls({
  ariaLabel,
  customRange,
  eventCountLabel,
  isPending,
  navLabel,
  navigate,
  noEventsLabel,
  onRangeChange,
  onViewModeChange,
  prevLabel,
  rangeOpen,
  rangePlaceholder,
  setRangeOpen,
  nextLabel,
  totalEvents,
  viewMode,
  viewOptions,
}: CalendarControlsProps) {
  return (
    <>
      <fieldset aria-label={ariaLabel} className="fixture-switch fixture-modes">
        {viewOptions.map(mode => (
          <button
            type="button"
            className="press"
            key={mode.id}
            onClick={() => onViewModeChange(mode.id)}
            aria-pressed={mode.id === viewMode}
          >
            {mode.label}
          </button>
        ))}
      </fieldset>

      {viewMode !== "range" && (
        <div className="fixture-nav">
          <button
            type="button"
            onClick={() => navigate("prev")}
            disabled={isPending}
            className="press flex h-11 w-11 items-center justify-center rounded-arena-control text-arena-text-sec hover:bg-arena-surface-el hover:text-arena-text transition-colors disabled:opacity-40"
            aria-label={prevLabel}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div className="flex flex-col items-center gap-0.5">
            <span className="fixture-period" aria-live="polite">
              {navLabel}
            </span>
            {isPending ? (
              <LoadingStatus className="text-arena-label" />
            ) : (
              <span className="sr-only">
                {totalEvents === 0 ? noEventsLabel : eventCountLabel}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => navigate("next")}
            disabled={isPending}
            className="press flex h-11 w-11 items-center justify-center rounded-arena-control text-arena-text-sec hover:bg-arena-surface-el hover:text-arena-text transition-colors disabled:opacity-40"
            aria-label={nextLabel}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      {viewMode === "range" && (
        <div className="mb-5 flex flex-col gap-2">
          <Popover open={rangeOpen} onOpenChange={setRangeOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2.5 rounded-arena-control px-4 py-3 text-arena-body font-semibold transition-colors hover:bg-arena-surface-el w-full"
                style={{
                  backgroundColor: "var(--color-arena-surface)",
                  border: "1px solid var(--color-arena-border)",
                }}
              >
                <Calendar size={16} className="text-arena-primary shrink-0" />
                <span className="text-arena-text flex-1 text-left">
                  {customRange?.from && customRange?.to
                    ? navLabel
                    : rangePlaceholder}
                </span>
                <ChevronRight size={14} className="text-arena-text-muted" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              className="w-auto p-0"
              align="start"
              style={{
                backgroundColor: "var(--color-arena-surface)",
                border: "1px solid var(--color-arena-border)",
              }}
            >
              <CalendarPicker
                mode="range"
                selected={customRange}
                onSelect={range => {
                  onRangeChange(range);
                  if (range?.from && range?.to) {
                    setRangeOpen(false);
                  }
                }}
                numberOfMonths={2}
                weekStartsOn={1}
                className="p-3"
              />
            </PopoverContent>
          </Popover>
          {isPending ? (
            <LoadingStatus className="px-1 text-arena-label" />
          ) : (
            customRange?.from &&
            customRange?.to && (
              <p className="text-arena-label text-arena-text-muted px-1">
                {totalEvents === 0 ? noEventsLabel : eventCountLabel}
              </p>
            )
          )}
        </div>
      )}
    </>
  );
}
