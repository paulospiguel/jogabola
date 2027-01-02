"use client";

import { format } from "date-fns";
import type { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import type {
  CreateEventFormState,
  ScheduleType,
  SetFormField,
} from "./create-event-form-types";

const SCHEDULE_TYPES: ScheduleType[] = ["fixed", "range", "recurring"];

interface ScheduleTypeFieldsProps {
  form: Pick<
    CreateEventFormState,
    | "scheduleType"
    | "startDate"
    | "endDate"
    | "recurrence"
    | "recurrenceEndDate"
  >;
  set: SetFormField;
  t: ReturnType<typeof useTranslations<"arenaCreateEvent">>;
  /** A callup for one fixture cannot repeat. */
  single?: boolean;
}

export function ScheduleTypeFields({
  form,
  set,
  t,
  single,
}: ScheduleTypeFieldsProps) {
  function handleScheduleTypeChange(next: ScheduleType) {
    if (next === form.scheduleType) return;
    set("scheduleType", next);
    set("endDate", null);
    set("recurrenceEndDate", null);
    set("recurrence", next === "recurring" ? "weekly" : "once");
  }

  return (
    <>
      <div>
        <Label className="mb-1.5 text-arena-body font-bold text-arena-text-sec block px-0.5">
          {t("labels.scheduleType")}
        </Label>
        <div
          className={cn("grid gap-2", single ? "grid-cols-2" : "grid-cols-3")}
        >
          {SCHEDULE_TYPES.filter(
            option => !single || option !== "recurring",
          ).map(option => (
            <button
              key={option}
              type="button"
              aria-pressed={form.scheduleType === option}
              onClick={() => handleScheduleTypeChange(option)}
              className={cn(
                "press min-h-11 rounded-arena-control border px-2 py-2.5 text-center text-arena-body font-bold transition-all",
                form.scheduleType === option
                  ? "border-arena-primary bg-arena-primary/10 text-arena-primary"
                  : "border-arena-border bg-arena-bg/30 text-arena-text-sec hover:bg-arena-surface-el",
              )}
            >
              {t(`scheduleType.${option}`)}
            </button>
          ))}
        </div>
      </div>

      {form.scheduleType === "range" && (
        <div>
          <Label
            className="mb-1.5 text-arena-body font-bold text-arena-text-sec block px-0.5"
            htmlFor="event-end-date-picker"
          >
            {t("labels.until")}
          </Label>
          <input
            id="event-end-date-picker"
            className="callup-until"
            type="datetime-local"
            min={
              form.startDate
                ? format(form.startDate, "yyyy-MM-dd'T'HH:mm")
                : undefined
            }
            value={
              form.endDate ? format(form.endDate, "yyyy-MM-dd'T'HH:mm") : ""
            }
            onChange={event =>
              set(
                "endDate",
                event.target.value ? new Date(event.target.value) : null,
              )
            }
          />
        </div>
      )}

      {form.scheduleType === "recurring" && (
        <>
          <div>
            <Label
              className="mb-1.5 text-arena-body font-bold text-arena-text-sec block px-0.5"
              htmlFor="event-recurrence-frequency"
            >
              {t("labels.recurrence")}
            </Label>
            <Select
              value={form.recurrence === "once" ? "weekly" : form.recurrence}
              onValueChange={value =>
                set("recurrence", value as "weekly" | "monthly")
              }
            >
              <SelectTrigger
                id="event-recurrence-frequency"
                className="h-11 w-full rounded-arena-control border-arena-border bg-arena-bg/50 text-arena-body text-arena-text font-semibold"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-arena-bg-sec border-arena-border">
                <SelectItem
                  value="weekly"
                  className="press min-h-11 text-arena-body"
                >
                  {t("recurrence.weekly")}
                </SelectItem>
                <SelectItem
                  value="monthly"
                  className="press min-h-11 text-arena-body"
                >
                  {t("recurrence.monthly")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label
              className="mb-1.5 text-arena-body font-bold text-arena-text-sec block px-0.5"
              htmlFor="event-recurrence-end-date-picker"
            >
              {t("labels.repeatUntil")}
            </Label>
            <input
              id="event-recurrence-end-date-picker"
              className="callup-until"
              type="date"
              required
              min={
                form.startDate
                  ? format(form.startDate, "yyyy-MM-dd")
                  : undefined
              }
              value={
                form.recurrenceEndDate
                  ? format(form.recurrenceEndDate, "yyyy-MM-dd")
                  : ""
              }
              onChange={event =>
                set(
                  "recurrenceEndDate",
                  event.target.value
                    ? new Date(`${event.target.value}T12:00`)
                    : null,
                )
              }
            />
          </div>
        </>
      )}
    </>
  );
}
