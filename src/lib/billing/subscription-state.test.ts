import type Stripe from "stripe";
import { describe, expect, it } from "vitest";
import { mirrorSubscription } from "./subscription-state";

const env = { STRIPE_PRICE_PRO_MONTHLY: "price_pro_m" };

function sub(status: string, priceId = "price_pro_m") {
  return {
    id: "sub_1",
    customer: "cus_1",
    status,
    cancel_at_period_end: false,
    items: {
      data: [{ price: { id: priceId }, current_period_end: 1_800_000_000 }],
    },
  } as unknown as Stripe.Subscription;
}

describe("mirrorSubscription", () => {
  it("keeps the plan while active or in the past_due grace window", () => {
    expect(mirrorSubscription(sub("active"), env)?.effectivePlanTier).toBe(
      "pro",
    );
    expect(mirrorSubscription(sub("past_due"), env)?.effectivePlanTier).toBe(
      "pro",
    );
  });

  it("drops to free when canceled or unpaid", () => {
    expect(mirrorSubscription(sub("canceled"), env)?.effectivePlanTier).toBe(
      "free",
    );
    expect(mirrorSubscription(sub("unpaid"), env)?.effectivePlanTier).toBe(
      "free",
    );
  });

  it("ignores prices that are not mapped", () => {
    expect(mirrorSubscription(sub("active", "price_other"), env)).toBeNull();
  });
});
