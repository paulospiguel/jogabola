import { describe, expect, it } from "vitest";
import { computeEffectivePlanTier, temporaryAccessEnd } from "./plan-access";

const now = new Date("2027-02-01T00:00:00Z");
const future = new Date("2027-03-01T00:00:00Z");
const past = new Date("2027-01-01T00:00:00Z");

describe("computeEffectivePlanTier", () => {
  it("uses the paid plan without temporary access", () => {
    expect(
      computeEffectivePlanTier({ planTier: "amateur", trialEndsAt: past, now }),
    ).toBe("amateur");
  });

  it("unlocks full access during the trial", () => {
    expect(
      computeEffectivePlanTier({ planTier: "free", trialEndsAt: future, now }),
    ).toBe("pro");
  });

  it("unlocks full access during a coupon", () => {
    expect(
      computeEffectivePlanTier({
        planTier: "free",
        trialEndsAt: past,
        couponEndsAt: future,
        now,
      }),
    ).toBe("pro");
  });

  it("never lowers a higher paid plan", () => {
    expect(
      computeEffectivePlanTier({
        planTier: "champion",
        trialEndsAt: future,
        now,
      }),
    ).toBe("champion");
  });

  it("falls back to free for unknown tiers once access ends", () => {
    expect(computeEffectivePlanTier({ planTier: "???", now })).toBe("free");
  });

  it("reports the latest valid end", () => {
    expect(
      temporaryAccessEnd({
        planTier: "free",
        trialEndsAt: future,
        couponEndsAt: past,
        now,
      }),
    ).toEqual(future);
  });
});
