import { describe, expect, it } from "vitest";
import { hasEventEnded } from "./event-time";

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
