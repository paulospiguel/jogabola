import type { PlanTier } from "@/constants/plans";

export type BillingInterval = "month" | "year";
export type PaidPlanTier = Exclude<PlanTier, "free" | "champion">;

export const PAID_PLAN_TIERS: readonly PaidPlanTier[] = [
  "basic",
  "amateur",
  "pro",
] as const;

/**
 * Env var holding the Stripe Price id for each paid plan and interval.
 * Prices are created in the Stripe Dashboard; the amounts live there, the app
 * only needs the ids. The EUR amounts shown in the UI come from PLAN_PRICING.
 */
export const PRICE_ENV_KEYS = {
  basic: {
    month: "STRIPE_PRICE_BASIC_MONTHLY",
    year: "STRIPE_PRICE_BASIC_ANNUAL",
  },
  amateur: {
    month: "STRIPE_PRICE_AMATEUR_MONTHLY",
    year: "STRIPE_PRICE_AMATEUR_ANNUAL",
  },
  pro: {
    month: "STRIPE_PRICE_PRO_MONTHLY",
    year: "STRIPE_PRICE_PRO_ANNUAL",
  },
} as const satisfies Record<PaidPlanTier, Record<BillingInterval, string>>;

type Env = Record<string, string | undefined>;

export function isPaidPlanTier(value: unknown): value is PaidPlanTier {
  return PAID_PLAN_TIERS.includes(value as PaidPlanTier);
}

export function getPriceId(
  tier: PaidPlanTier,
  interval: BillingInterval,
  env: Env = process.env,
): string | null {
  const value = env[PRICE_ENV_KEYS[tier][interval]]?.trim();
  return value ? value : null;
}

/** Reverse lookup used by webhooks: Stripe Price id -> plan and interval. */
export function resolvePlanFromPriceId(
  priceId: string | null | undefined,
  env: Env = process.env,
): { tier: PaidPlanTier; interval: BillingInterval } | null {
  if (!priceId) return null;
  for (const tier of PAID_PLAN_TIERS) {
    for (const interval of ["month", "year"] as const) {
      if (getPriceId(tier, interval, env) === priceId) {
        return { tier, interval };
      }
    }
  }
  return null;
}

export function isBillingConfigured(env: Env = process.env): boolean {
  return Boolean(
    env.STRIPE_SECRET_KEY?.trim() && env.STRIPE_WEBHOOK_SECRET?.trim(),
  );
}

/** Env var names still empty, so the owner knows what is left to fill in. */
export function getMissingBillingEnv(env: Env = process.env): string[] {
  const required = [
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    ...PAID_PLAN_TIERS.flatMap(t => Object.values(PRICE_ENV_KEYS[t])),
  ];
  return required.filter(key => !env[key]?.trim());
}
