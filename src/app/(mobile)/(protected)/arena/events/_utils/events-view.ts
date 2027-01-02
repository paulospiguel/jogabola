/**
 * Pure, framework-free presentation logic for the Arena events list screen.
 * No React/DB/hooks imports here — keep this deterministic and unit-testable.
 */

import type { EventStatus } from "@/types/events";

export type EventPartitionStatus = EventStatus;

export interface EventPartitionInput {
  id: number;
  startDate: Date;
  status: EventPartitionStatus;
  recurrenceGroupId?: string | null;
}

export interface PartitionedEvents<E> {
  upcoming: E[];
  past: E[];
}

/**
 * Splits a list of events into "upcoming" (Próximos) and "past" (Anteriores)
 * sections, relative to `now`. The two sections are derived independently
 * from the full input list — an empty `upcoming` result must never cause
 * `past` to be empty too, and vice versa; each section only depends on its
 * own filter/sort rule.
 *
 * Upcoming excludes cancelled events (mirrors `selectActiveEvent` in
 * `dashboard-cockpit.ts`: a cancelled event, even if scheduled in the
 * future, is not something to promote as "what's next"). Past events keep
 * every status, including cancelled — a cancelled event that already
 * happened is still part of the team's history.
 *
 * Sort order matches the "what's next / what happened" convention already
 * used by the events list before this refactor: upcoming ascending
 * (soonest first), past descending (most recent first).
 *
 * `upcoming` is additionally collapsed by recurring series (see
 * `collapseUpcomingSeries`) — `past` is never collapsed, so every occurrence
 * that already happened keeps its own card in the history.
 */
export function partitionEventsByDate<E extends EventPartitionInput>(
  events: E[],
  now: Date,
  selectedDay?: string | null,
): PartitionedEvents<E> {
  const nowMs = now.getTime();
  // Select before collapsing recurring events, otherwise later dates appear empty.
  const relevant = selectedDay
    ? events.filter(e => toLocalDateKey(e.startDate) === selectedDay)
    : events;

  const upcoming = collapseUpcomingSeries(
    relevant
      .filter(
        event =>
          event.status !== "cancelled" &&
          event.status !== "completed" &&
          event.startDate.getTime() >= nowMs,
      )
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime()),
  );

  const past = relevant
    .filter(
      event =>
        event.status === "completed" || event.startDate.getTime() < nowMs,
    )
    .sort((a, b) => b.startDate.getTime() - a.startDate.getTime());

  return { upcoming, past };
}

/**
 * Collapses a list of already-ascending-sorted events down to one entry per
 * `recurrenceGroupId` — the earliest occurrence of each series, since it's
 * the first one encountered in ascending order. Events without a
 * `recurrenceGroupId` (standalone, non-recurring) are never collapsed.
 */
function collapseUpcomingSeries<E extends EventPartitionInput>(
  ascendingEvents: E[],
): E[] {
  const seenGroups = new Set<string>();
  const collapsed: E[] = [];

  for (const event of ascendingEvents) {
    if (!event.recurrenceGroupId) {
      collapsed.push(event);
      continue;
    }
    if (seenGroups.has(event.recurrenceGroupId)) continue;
    seenGroups.add(event.recurrenceGroupId);
    collapsed.push(event);
  }

  return collapsed;
}

export interface WeekStripDay {
  date: Date;
  dateKey: string;
  isToday: boolean;
  hasEvents: boolean;
  eventCount: number;
}

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Builds the 7-day (Monday–Sunday) strip containing `referenceDate` and marks
 * which days have at least one non-cancelled event.
 */
export function buildWeekStripDays(
  referenceDate: Date,
  events: EventPartitionInput[],
): WeekStripDay[] {
  const todayKey = toLocalDateKey(referenceDate);
  const weekday = referenceDate.getDay();
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  const monday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + mondayOffset,
  );

  const countsByDay = new Map<string, number>();
  for (const event of events) {
    if (event.status === "cancelled") continue;
    const key = toLocalDateKey(new Date(event.startDate));
    countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
  }

  return Array.from({ length: 7 }, (_, index) => {
    const dayDate = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + index,
    );
    const dateKey = toLocalDateKey(dayDate);
    const eventCount = countsByDay.get(dateKey) ?? 0;
    return {
      date: dayDate,
      dateKey,
      isToday: dateKey === todayKey,
      hasEvents: eventCount > 0,
      eventCount,
    };
  });
}

export interface ParticipantProgress {
  current: number;
  max: number | null;
  percent: number;
}

export function parseParticipantProgress(
  currentParticipants: string | number,
  maxParticipants: string | number | null | undefined,
): ParticipantProgress {
  const parsedCurrent = Number.parseInt(String(currentParticipants), 10);
  const current =
    Number.isFinite(parsedCurrent) && parsedCurrent > 0 ? parsedCurrent : 0;
  const parsedMax =
    maxParticipants != null && maxParticipants !== ""
      ? Number.parseInt(String(maxParticipants), 10)
      : Number.NaN;
  const max = Number.isFinite(parsedMax) && parsedMax > 0 ? parsedMax : null;
  const percent = max ? Math.min(100, Math.round((current / max) * 100)) : 0;

  return { current, max, percent };
}
