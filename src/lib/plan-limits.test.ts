import { describe, expect, it } from "vitest";
import { PLAN_LIMITS, PLAN_ORDER, PLAN_PRICING } from "@/constants/plans";
import {
  canAddPlayerToTeam,
  canCreateTeam,
  findEventLimitOverflow,
  monthKey,
  normalizePlanTier,
} from "./plan-limits";

describe("plan-limits", () => {
  it("exposes the 5 progressive club plan tiers in order", () => {
    expect(PLAN_ORDER).toEqual(["free", "basic", "amateur", "pro", "champion"]);
  });

  it("normalizes canonical and legacy plan tiers safely", () => {
    expect(normalizePlanTier("free")).toBe("free");
    expect(normalizePlanTier("BASE")).toBe("free");
    expect(normalizePlanTier("basic")).toBe("basic");
    expect(normalizePlanTier("AMATEUR")).toBe("amateur");
    expect(normalizePlanTier("pro")).toBe("pro");
    expect(normalizePlanTier("ELITE")).toBe("champion");
    expect(normalizePlanTier("elite")).toBe("champion");
    expect(normalizePlanTier("champion")).toBe("champion");
    expect(normalizePlanTier("unknown-tier")).toBe("free");
    expect(normalizePlanTier(null)).toBe("free");
  });

  it("enforces monotonically increasing team limits across tiers", () => {
    expect(canCreateTeam("free", 2)).toBe(true);
    expect(canCreateTeam("free", 3)).toBe(false);
    expect(canCreateTeam("basic", 4)).toBe(true);
    expect(canCreateTeam("basic", 5)).toBe(false);
    expect(canCreateTeam("amateur", 9)).toBe(true);
    expect(canCreateTeam("amateur", 10)).toBe(false);
    expect(canCreateTeam("pro", 24)).toBe(true);
    expect(canCreateTeam("pro", 25)).toBe(false);
    expect(canCreateTeam("champion", 200)).toBe(true);
    expect(canCreateTeam("ELITE", 200)).toBe(true);
  });

  it("keeps virtual staff gated to amateur and above and marks champion contact-only", () => {
    expect(PLAN_LIMITS.free.includesVirtualStaff).toBe(false);
    expect(PLAN_LIMITS.basic.includesVirtualStaff).toBe(false);
    expect(PLAN_LIMITS.amateur.includesVirtualStaff).toBe(true);
    expect(PLAN_LIMITS.pro.includesVirtualStaff).toBe(true);
    expect(PLAN_LIMITS.champion.includesVirtualStaff).toBe(true);
    expect(PLAN_PRICING.champion.isContactOnly).toBe(true);
    expect(PLAN_PRICING.free.monthlyEur).toBe(0);
  });

  it("caps athletes per team by plan", () => {
    expect(canAddPlayerToTeam("free", 24)).toBe(true);
    expect(canAddPlayerToTeam("free", 25)).toBe(false);
    expect(canAddPlayerToTeam("basic", 34)).toBe(true);
    expect(canAddPlayerToTeam("basic", 35)).toBe(false);
    expect(canAddPlayerToTeam("pro", 100)).toBe(false);
    expect(canAddPlayerToTeam("champion", 500)).toBe(true);
  });

  it("keys months in UTC", () => {
    expect(monthKey(new Date("2026-11-30T23:30:00Z"))).toBe("2026-11");
    expect(monthKey(new Date("2026-12-01T00:00:00Z"))).toBe("2026-12");
  });

  it("finds the first month whose events would exceed the plan", () => {
    const existing = [
      ...Array.from({ length: 9 }, () => new Date("2026-11-10T20:00:00Z")),
    ];
    expect(
      findEventLimitOverflow("free", existing, [
        new Date("2026-11-28T20:00:00Z"),
      ]),
    ).toBeNull();
    expect(
      findEventLimitOverflow("free", existing, [
        new Date("2026-11-28T20:00:00Z"),
        new Date("2026-11-29T20:00:00Z"),
      ]),
    ).toBe("2026-11");
    expect(
      findEventLimitOverflow("free", existing, [
        new Date("2026-12-05T20:00:00Z"),
      ]),
    ).toBeNull();
    expect(
      findEventLimitOverflow(
        "basic",
        existing,
        Array.from({ length: 21 }, () => new Date("2026-11-20T20:00:00Z")),
      ),
    ).toBeNull();
  });

  it("counts a weekly recurrence against each month separately", () => {
    const weekly = Array.from(
      { length: 11 },
      (_, i) => new Date(Date.UTC(2027, 0, 3 + i * 7, 20)),
    );
    // Jan has 5 Sundays, Feb 4, Mar 2 → never more than 10 in one month.
    expect(findEventLimitOverflow("free", [], weekly)).toBeNull();
    expect(
      findEventLimitOverflow(
        "free",
        Array.from({ length: 7 }, () => new Date(Date.UTC(2027, 0, 1))),
        weekly,
      ),
    ).toBe("2027-01");
  });
});
