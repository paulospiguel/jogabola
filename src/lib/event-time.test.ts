import { describe, expect, it } from "vitest";
import { hasEventEnded, lateCancellationFine } from "./event-time";

const now = new Date("2026-12-18T12:00:00Z");

describe("hasEventEnded", () => {
  it("uses endsAt when present", () => {
    expect(
      hasEventEnded(
        { startsAt: "2026-12-18T10:00:00Z", endsAt: "2026-12-18T13:00:00Z" },
        now,
      ),
    ).toBe(false);
    expect(
      hasEventEnded(
        { startsAt: "2026-12-18T09:00:00Z", endsAt: "2026-12-18T11:00:00Z" },
        now,
      ),
    ).toBe(true);
  });

  it("falls back to startsAt without endsAt", () => {
    expect(hasEventEnded({ startsAt: "2026-12-18T11:00:00Z" }, now)).toBe(true);
    expect(hasEventEnded({ startsAt: "2026-12-19T11:00:00Z" }, now)).toBe(
      false,
    );
  });

  it("is not ended when no date is known", () => {
    expect(hasEventEnded({ startsAt: null }, now)).toBe(false);
  });
});

describe("late cancellation", () => {
  it("excludes reserves and both boundaries", () => {
    const start = now.getTime();
    expect(lateCancellationFine(now, "confirmed", 450, start)).toBeNull();
    expect(
      lateCancellationFine(now, "confirmed", 450, start - 86400000),
    ).toBeNull();
    expect(lateCancellationFine(now, "reserve", 450, start - 1000)).toBeNull();
  });
  it("uses the opt-in amount and leaves zero disabled", () => {
    expect(
      lateCancellationFine(now, "confirmed", 450, now.getTime() - 1000),
    ).toBe(450);
    expect(
      lateCancellationFine(now, "confirmed", 0, now.getTime() - 1000),
    ).toBeNull();
  });
});
