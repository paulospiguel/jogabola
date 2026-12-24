import type Stripe from "stripe";
import type { PlanTier } from "@/constants/plans";
import {
  type BillingInterval,
  type PaidPlanTier,
  resolvePlanFromPriceId,
} from "./config";

/**
 * Statuses that keep the paid plan. `past_due` stays on during Stripe's retry
 * window (grace period); the tolerance itself is configured in Stripe.
 */
const ENTITLED_STATUSES: ReadonlySet<Stripe.Subscription.Status> = new Set([
  "active",
  "trialing",
  "past_due",
]);

export type MirroredSubscription = {
  stripeSubscriptionId: string;
  stripeCustomerId: string;
  stripePriceId: string;
  planTier: PaidPlanTier;
  interval: BillingInterval;
  status: Stripe.Subscription.Status;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  /** Plan the user should have right now. */
  effectivePlanTier: PlanTier;
};

export function mirrorSubscription(
  sub: Stripe.Subscription,
  env: Record<string, string | undefined> = process.env,
): MirroredSubscription | null {
  const item = sub.items.data[0];
  const priceId = item?.price.id;
  const plan = resolvePlanFromPriceId(priceId, env);
  if (!item || !priceId || !plan) return null;

  const periodEnd = item.current_period_end;
  return {
    stripeSubscriptionId: sub.id,
    stripeCustomerId:
      typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    stripePriceId: priceId,
    planTier: plan.tier,
    interval: plan.interval,
    status: sub.status,
    currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
    cancelAtPeriodEnd: sub.cancel_at_period_end,
    effectivePlanTier: ENTITLED_STATUSES.has(sub.status) ? plan.tier : "free",
  };
}
