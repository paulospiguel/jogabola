import { randomInt } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateCouponCode(length = 8): string {
  return Array.from(
    { length },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join("");
}

export function normalizeCouponCode(raw: string): string {
  return raw.replace(/[\s-]/g, "").toUpperCase();
}

export type CouponRedemptionError =
  | "COUPON_NOT_FOUND"
  | "COUPON_REVOKED"
  | "COUPON_EXPIRED"
  | "COUPON_EXHAUSTED"
  | "COUPON_ALREADY_USED";

export type CouponFacts = {
  revokedAt: Date | null;
  redeemBy: Date | null;
  maxRedemptions: number;
  redemptionCount: number;
  alreadyRedeemedByUser: boolean;
};

export function checkCouponRedeemable(
  facts: CouponFacts,
  now: Date,
): CouponRedemptionError | null {
  if (facts.revokedAt) return "COUPON_REVOKED";
  if (facts.redeemBy && facts.redeemBy.getTime() <= now.getTime())
    return "COUPON_EXPIRED";
  if (facts.alreadyRedeemedByUser) return "COUPON_ALREADY_USED";
  if (facts.redemptionCount >= facts.maxRedemptions) return "COUPON_EXHAUSTED";
  return null;
}

/** Extra days stack on top of access the user still has; otherwise start now. */
export function couponAccessEnd(
  now: Date,
  currentAccessEnd: Date | null,
  durationDays: number,
): Date {
  const base =
    currentAccessEnd && currentAccessEnd.getTime() > now.getTime()
      ? currentAccessEnd
      : now;
  return new Date(base.getTime() + durationDays * 24 * 60 * 60 * 1000);
}
