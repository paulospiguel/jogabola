import { TZDateMini } from "@date-fns/tz";
import { UTCDateMini } from "@date-fns/utc";
import {
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  startOfDay,
} from "date-fns";

/**
 * Pure, framework-free scheduling logic for the create-event flow. No
 * DB/React imports here — keep this deterministic and unit-testable.
 */

export const MAX_RECURRING_OCCURRENCES = 104;
export const MAX_RANGE_DAYS = 90;

export type RecurrenceFrequency = "weekly" | "monthly";

export interface GenerateOccurrencesInput {
  start: Date;
  frequency: RecurrenceFrequency;
  /** Series boundary — only its calendar date is used, its time is ignored. */
  endDate: Date;
  /** Calendar used for local kick-off time, including daylight saving changes. */
  timeZone?: string;
}

export type GenerateOccurrencesResult =
  | { success: true; occurrences: Date[] }
  | { success: false; error: "END_BEFORE_START" | "TOO_MANY_OCCURRENCES" };

// date-fns 3 clones a Date without carrying its IANA zone. Step on a
// UTC calendar, then interpret each local kick-off in the creator's zone.
function calendarDate(instant: Date, timeZone?: string) {
  if (!timeZone) return instant;
  const date = new TZDateMini(instant, timeZone);
  return new UTCDateMini(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  );
}

function kickOff(date: Date, timeZone?: string) {
  if (!timeZone) return date;
  const instant = new TZDateMini(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
    timeZone,
  );
  return new Date(instant.getTime());
}

export function generateRecurringOccurrences({
  start,
  frequency,
  endDate,
  timeZone,
}: GenerateOccurrencesInput): GenerateOccurrencesResult {
  const localStart = calendarDate(start, timeZone);
  const boundary = startOfDay(calendarDate(endDate, timeZone));

  if (startOfDay(localStart).getTime() > boundary.getTime()) {
    return { success: false, error: "END_BEFORE_START" };
  }

  const step = frequency === "weekly" ? addWeeks : addMonths;
  const occurrences: Date[] = [];

  for (let n = 0; n <= MAX_RECURRING_OCCURRENCES; n++) {
    const occurrence = step(localStart, n);
    if (startOfDay(occurrence).getTime() > boundary.getTime()) break;
    occurrences.push(
      n === 0 ? new Date(start.getTime()) : kickOff(occurrence, timeZone),
    );
  }

  if (occurrences.length > MAX_RECURRING_OCCURRENCES) {
    return { success: false, error: "TOO_MANY_OCCURRENCES" };
  }

  return { success: true, occurrences };
}

export type ValidateRangeResult =
  | { success: true }
  | { success: false; error: "END_BEFORE_START" | "TOO_LONG" };

export function validateEventRange(
  start: Date,
  end: Date,
  timeZone?: string,
): ValidateRangeResult {
  if (end.getTime() <= start.getTime()) {
    return { success: false, error: "END_BEFORE_START" };
  }

  if (
    differenceInCalendarDays(
      calendarDate(end, timeZone),
      calendarDate(start, timeZone),
    ) > MAX_RANGE_DAYS
  ) {
    return { success: false, error: "TOO_LONG" };
  }

  return { success: true };
}
