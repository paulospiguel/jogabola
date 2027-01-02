import { describe, expect, it } from "vitest";
import {
  checkCouponRedeemable,
  couponAccessEnd,
  generateCouponCode,
  normalizeCouponCode,
} from "./coupons";
import { isPlatformAdminEmail } from "./platform-admin";

const now = new Date("2027-02-01T00:00:00Z");
const open = {
  revokedAt: null,
  redeemBy: null,
  maxRedemptions: 2,
  redemptionCount: 0,
  alreadyRedeemedByUser: false,
};

describe("checkCouponRedeemable", () => {
  it("accepts an open coupon", () => {
    expect(checkCouponRedeemable(open, now)).toBeNull();
  });
  it("rejects revoked, expired, used and exhausted coupons", () => {
    expect(checkCouponRedeemable({ ...open, revokedAt: now }, now)).toBe(
      "COUPON_REVOKED",
    );
    expect(
      checkCouponRedeemable({ ...open, redeemBy: new Date("2027-01-01") }, now),
    ).toBe("COUPON_EXPIRED");
    expect(
      checkCouponRedeemable({ ...open, alreadyRedeemedByUser: true }, now),
    ).toBe("COUPON_ALREADY_USED");
    expect(checkCouponRedeemable({ ...open, redemptionCount: 2 }, now)).toBe(
      "COUPON_EXHAUSTED",
    );
  });
});

describe("couponAccessEnd", () => {
  it("starts now when there is no current access", () => {
    expect(couponAccessEnd(now, null, 30).toISOString()).toBe(
      "2027-03-03T00:00:00.000Z",
    );
  });
  it("stacks on access that is still running", () => {
    const current = new Date("2027-02-11T00:00:00Z");
    expect(couponAccessEnd(now, current, 15).toISOString()).toBe(
      "2027-02-26T00:00:00.000Z",
    );
  });
  it("ignores access that already ended", () => {
    expect(couponAccessEnd(now, new Date("2027-01-01"), 15).toISOString()).toBe(
      "2027-02-16T00:00:00.000Z",
    );
  });
});

describe("codes", () => {
  it("generates readable codes and normalizes input", () => {
    expect(generateCouponCode()).toMatch(/^[A-Z2-9]{8}$/);
    expect(normalizeCouponCode(" ab-cd 12 ")).toBe("ABCD12");
  });
});

describe("isPlatformAdminEmail", () => {
  const env = { PLATFORM_ADMIN_EMAILS: "A@x.com, b@x.com" };
  it("matches case-insensitively and denies everyone else", () => {
    expect(isPlatformAdminEmail("a@X.com", env)).toBe(true);
    expect(isPlatformAdminEmail("c@x.com", env)).toBe(false);
    expect(isPlatformAdminEmail("a@x.com", {})).toBe(false);
    expect(isPlatformAdminEmail(null, env)).toBe(false);
  });
});
