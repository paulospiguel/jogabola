import { describe, expect, it } from "vitest";
import {
  getMissingBillingEnv,
  getPriceId,
  isBillingConfigured,
  resolvePlanFromPriceId,
} from "./config";

const env = {
  STRIPE_SECRET_KEY: "sk_test_x",
  STRIPE_WEBHOOK_SECRET: "whsec_x",
  STRIPE_PRICE_AMATEUR_ANNUAL: "price_am_y",
};

describe("billing config", () => {
  it("maps plan and interval to the configured price", () => {
    expect(getPriceId("amateur", "year", env)).toBe("price_am_y");
    expect(getPriceId("amateur", "month", env)).toBeNull();
  });

  it("resolves a price id back to its plan", () => {
    expect(resolvePlanFromPriceId("price_am_y", env)).toEqual({
      tier: "amateur",
      interval: "year",
    });
    expect(resolvePlanFromPriceId("price_unknown", env)).toBeNull();
    expect(resolvePlanFromPriceId(null, env)).toBeNull();
  });

  it("reports what is still missing", () => {
    expect(isBillingConfigured({})).toBe(false);
    expect(isBillingConfigured(env)).toBe(true);
    expect(getMissingBillingEnv(env)).toContain("STRIPE_PRICE_PRO_MONTHLY");
    expect(getMissingBillingEnv(env)).not.toContain("STRIPE_SECRET_KEY");
  });
});
