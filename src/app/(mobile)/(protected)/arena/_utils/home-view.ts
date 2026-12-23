import type { Participant } from "@/hooks/use-event-attendance";
import {
  filterUnanswered,
  personalResponseLabel,
} from "@/lib/arena-personal-response";

interface Replies {
  confirmed: Participant[];
  reserves: Participant[];
  pending: Participant[];
  isLoading: boolean;
  isRosterHidden: boolean;
  error: unknown;
}

// Neither remaining capacity nor a missing roster entry implies an invitation.
export function matchReplies(r: Replies, userId: string) {
  if (r.isRosterHidden || r.isLoading || r.error) return null;
  const mine = (p: Participant) => p.id === userId;
  const pending = filterUnanswered(r.pending);
  const status = r.confirmed.some(mine)
    ? "answered"
    : r.reserves.some(mine)
      ? "reserve"
      : pending.some(mine)
        ? "pending"
        : r.pending.some(
              p =>
                mine(p) &&
                personalResponseLabel(p.status ?? null) === "personal.absent",
            )
          ? "declined"
          : null;
  return { status, pending: pending.length, confirmed: r.confirmed.length };
}

export function sameWeek(date: Date, now: Date) {
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const next = new Date(monday);
  next.setDate(next.getDate() + 7);
  return date >= monday && date < next;
}

export function nextDate(date: Date, locale: string, withinWeek: boolean) {
  const day = new Intl.DateTimeFormat(locale, { weekday: "short" })
    .format(date)
    .replace(/\.$/, "");
  const month = withinWeek
    ? ""
    : ` ${new Intl.DateTimeFormat(locale, { month: "short" }).format(date).replace(/\.$/, "")}`;
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
  return `${day.charAt(0).toLocaleUpperCase(locale)}${day.slice(1)} ${date.getDate()}${month} · ${time}`;
}
