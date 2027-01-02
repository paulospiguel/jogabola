import { eq, max } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { PLAN_ORDER, type PlanTier } from "@/constants/plans";
import type * as schema from "@/db/schema";
import { couponRedemptions } from "@/db/schema";
import { normalizePlanTier } from "@/lib/plan-limits";

/** Tier that trial and coupon access unlock: every feature, largest sale limits. */
export const FULL_ACCESS_TIER: PlanTier = "pro";

export const TRIAL_DAYS = 30;

type PlanAccessInput = {
  planTier: string | null | undefined;
  trialEndsAt?: Date | null;
  couponEndsAt?: Date | null;
  now?: Date;
};

function tierRank(tier: PlanTier): number {
  return PLAN_ORDER.indexOf(tier);
}

/** Latest instant at which temporary full access ends, or null if none. */
export function temporaryAccessEnd(input: PlanAccessInput): Date | null {
  const now = (input.now ?? new Date()).getTime();
  const ends = [input.trialEndsAt, input.couponEndsAt].filter(
    (date): date is Date => date != null && date.getTime() > now,
  );
  if (ends.length === 0) return null;
  return new Date(Math.max(...ends.map(date => date.getTime())));
}

/**
 * The plan enforced right now: the higher of the paid plan (owned by Stripe)
 * and full access while a trial or coupon is valid. Stripe's webhook rewrites
 * `user.planTier`, so temporary access must never be stored there.
 */
export function computeEffectivePlanTier(input: PlanAccessInput): PlanTier {
  const paid = normalizePlanTier(input.planTier);
  if (temporaryAccessEnd(input) === null) return paid;
  return tierRank(paid) >= tierRank(FULL_ACCESS_TIER) ? paid : FULL_ACCESS_TIER;
}

export type PlanAccessDb = Pick<PostgresJsDatabase<typeof schema>, "select">;

export async function getCouponAccessEnd(
  executor: PlanAccessDb,
  userId: string,
): Promise<Date | null> {
  const [row] = await executor
    .select({ endsAt: max(couponRedemptions.accessEndsAt) })
    .from(couponRedemptions)
    .where(eq(couponRedemptions.userId, userId));
  return row?.endsAt ? new Date(row.endsAt) : null;
}

/** Resolve the enforced tier from a user row already read by the caller. */
export async function resolveEffectivePlanTier(
  executor: PlanAccessDb,
  row: {
    id: string;
    planTier: string | null | undefined;
    trialEndsAt?: Date | null;
  },
  now = new Date(),
): Promise<PlanTier> {
  return computeEffectivePlanTier({
    planTier: row.planTier,
    trialEndsAt: row.trialEndsAt,
    couponEndsAt: await getCouponAccessEnd(executor, row.id),
    now,
  });
}
