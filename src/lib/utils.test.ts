import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatRelativeTime } from "./utils";

describe("formatRelativeTime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-02T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it.each([
    ["pt", "agora", "há 3 minutos", "há 2 dias"],
    ["en", "now", "3 minutes ago", "2 days ago"],
    ["es", "ahora", "hace 3 minutos", "hace 2 días"],
    ["fr", "maintenant", "il y a 3 minutes", "il y a 2 jours"],
  ])("reads naturally in %s", (locale, now, minutes, days) => {
    expect(formatRelativeTime("2027-01-02T11:59:20Z", locale)).toBe(now);
    // A clock slightly ahead must not announce the future.
    expect(formatRelativeTime("2027-01-02T12:00:05Z", locale)).toBe(now);
    expect(formatRelativeTime("2027-01-02T11:57:00Z", locale)).toBe(minutes);
    expect(formatRelativeTime("2026-12-31T12:00:00Z", locale)).toBe(days);
  });
});
