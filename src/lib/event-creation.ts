import type { CreateEventFormState } from "@/components/arena/create-event-form-types";
import type { CreateMatchSessionInput } from "@/db/queries/match-sessions";
import {
  generateRecurringOccurrences,
  validateEventRange,
} from "@/lib/event-recurrence";

/** A callup opened from a fixture, with its own draft. */
export interface CallupFixture {
  id: number;
  title: string;
  startsAt: string;
}

export function draftKey(userId: string, teamId: number, fixtureId?: number) {
  return ["callup-draft", userId, teamId, fixtureId ?? null] as const;
}

export function feeInCents(raw: string) {
  const value = raw.trim().replace(/\s*€$/, "");
  if (!value) return 0;
  if (!/^\d+([.,]\d{0,2})?$/.test(value)) return null;
  const [whole, decimal = ""] = value.split(/[.,]/);
  const cents = Number(whole) * 100 + Number(decimal.padEnd(2, "0"));
  return cents <= 2147483647 ? cents : null;
}

export function validSchedule(form: CreateEventFormState, now = Date.now()) {
  const start = form.startDate;
  if (!start || !(start.getTime() > now)) return false;
  if (form.scheduleType === "range")
    return (
      !!form.endDate &&
      form.endDate > start &&
      validateEventRange(start, form.endDate).success
    );
  if (form.scheduleType === "recurring")
    return (
      !!form.recurrenceEndDate &&
      form.recurrence !== "once" &&
      generateRecurringOccurrences({
        start,
        frequency: form.recurrence,
        endDate: form.recurrenceEndDate,
      }).success
    );
  return true;
}

export function creationInput(
  form: CreateEventFormState,
  teamId: number,
  selectedPlayerIds: string[],
  requestId: string,
  fixtureId?: number,
): CreateMatchSessionInput | null {
  if (
    !form.startDate ||
    !validSchedule(form) ||
    !form.title.trim() ||
    !form.location.trim()
  )
    return null;
  const recurring = form.scheduleType === "recurring";
  return {
    requestId,
    timeZone:
      form.scheduleType === "fixed"
        ? undefined
        : Intl.DateTimeFormat().resolvedOptions().timeZone,
    teamId,
    fixtureId,
    type: form.type === "other" ? "challenge" : form.type,
    title: form.title.trim(),
    location: form.location.trim(),
    coverImageUrl: form.coverImageUrl,
    startDate: form.startDate,
    endDate:
      form.scheduleType === "range" ? (form.endDate ?? undefined) : undefined,
    recurrence: recurring ? form.recurrence : "once",
    recurrenceFrequency:
      recurring && form.recurrence !== "once" ? form.recurrence : undefined,
    recurrenceEndDate: recurring
      ? (form.recurrenceEndDate ?? undefined)
      : undefined,
    maxParticipants: form.maxPlayers,
    priceCents: form.priceCents,
    rosterOnly: form.rosterOnly,
    invitedPlayers: selectedPlayerIds.map(id => ({ id })),
  };
}

export function newCallup(now = new Date()): CreateEventFormState {
  const start = new Date(now);
  start.setDate(start.getDate() + 1);
  start.setHours(18, 0, 0, 0);
  return {
    type: "game",
    title: "",
    location: "",
    coverImageUrl: null,
    startDate: start,
    maxPlayers: "14",
    scheduleType: "fixed",
    endDate: null,
    recurrenceEndDate: null,
    recurrence: "once",
    priceCents: 0,
    rosterOnly: false,
  };
}
