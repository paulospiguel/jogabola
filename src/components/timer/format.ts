/** Format seconds as mm:ss (or h:mm:ss above 1h). */
export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Short "12'" style match-minute label for the timeline. */
export function formatMinute(atSec: number): string {
  return `${Math.floor(atSec / 60)}'`;
}

const PT_MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

export function formatMatchDate(
  createdAt: number,
  now = Date.now(),
  options?: { today?: string; yesterday?: string; locale?: string },
): string {
  const createdDate = new Date(createdAt);
  const today = new Date(now);
  const time = `${String(createdDate.getHours()).padStart(2, "0")}:${String(createdDate.getMinutes()).padStart(2, "0")}`;

  if (createdDate.toDateString() === today.toDateString()) {
    return `${options?.today ?? "hoje"} · ${time}`;
  }

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (createdDate.toDateString() === yesterday.toDateString()) {
    return `${options?.yesterday ?? "ontem"} · ${time}`;
  }

  if (options?.locale) {
    return new Intl.DateTimeFormat(options.locale, {
      day: "numeric",
      month: "short",
    }).format(createdDate);
  }

  return `${createdDate.getDate()} ${PT_MONTHS[createdDate.getMonth()]}`;
}

export function uid(): string {
  return (
    Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
  );
}
