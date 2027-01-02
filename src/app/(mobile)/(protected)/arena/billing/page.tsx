import { and, eq, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { PLAN_LIMITS } from "@/constants/plans";
import { db } from "@/db/client";
import { billingSubscriptions, teams, user as userTable } from "@/db/schema";
import {
  getPriceId,
  isBillingConfigured,
  PAID_PLAN_TIERS,
} from "@/lib/billing/config";
import { getCachedSession } from "@/lib/get-session";
import {
  getCouponAccessEnd,
  resolveEffectivePlanTier,
  temporaryAccessEnd,
} from "@/lib/plan-access";
import { reconcileTeamFreeze } from "@/lib/plan-freeze";
import { normalizePlanTier } from "@/lib/plan-limits";
import { BillingView } from "./_components/billing-view";
import { PlanAccessCard } from "./_components/plan-access-card";

export default async function ArenaBillingPage({
  searchParams,
}: {
  searchParams: Promise<{ billing?: string }>;
}) {
  const { billing } = await searchParams;
  const session = await getCachedSession();
  if (!session?.user) redirect("/auth");

  const [subscription] = await db
    .select()
    .from(billingSubscriptions)
    .where(eq(billingSubscriptions.userId, session.user.id))
    .limit(1)
    .catch(() => []);

  const [account] = await db
    .select({
      planTier: userTable.planTier,
      trialEndsAt: userTable.trialEndsAt,
    })
    .from(userTable)
    .where(eq(userTable.id, session.user.id))
    .limit(1);
  const couponEndsAt = await getCouponAccessEnd(db, session.user.id);
  const effectiveTier = await resolveEffectivePlanTier(db, {
    id: session.user.id,
    ...account,
  });
  await reconcileTeamFreeze(db, session.user.id, effectiveTier);
  const ownedTeams = await db
    .select({
      id: teams.id,
      name: teams.name,
      planFrozenAt: teams.planFrozenAt,
    })
    .from(teams)
    .where(and(eq(teams.ownerId, session.user.id), isNull(teams.archivedAt)))
    .orderBy(teams.name);
  const accessEnd = temporaryAccessEnd({
    planTier: account?.planTier,
    trialEndsAt: account?.trialEndsAt,
    couponEndsAt,
  });

  const configured = isBillingConfigured();
  // Which plan/interval combos have a Stripe price id (booleans only, no ids).
  const available = Object.fromEntries(
    PAID_PLAN_TIERS.map(tier => [
      tier,
      {
        month: configured && Boolean(getPriceId(tier, "month")),
        year: configured && Boolean(getPriceId(tier, "year")),
      },
    ]),
  );

  return (
    <div className="jb-page">
      <div className="jb-page-inner">
        <PlanAccessCard
          accessEndsAt={accessEnd?.toISOString() ?? null}
          teamLimit={PLAN_LIMITS[effectiveTier].maxTeams}
          teams={ownedTeams.map(team => ({
            id: team.id,
            name: team.name,
            frozen: team.planFrozenAt != null,
          }))}
        />
        <BillingView
          returnStatus={
            billing === "success" || billing === "cancelled" ? billing : null
          }
          configured={configured}
          available={available}
          currentTier={normalizePlanTier(
            (session.user as { planTier?: string }).planTier ?? "free",
          )}
          subscription={
            subscription
              ? {
                  status: subscription.status,
                  interval: subscription.interval as "month" | "year",
                  planTier: subscription.planTier,
                  currentPeriodEnd:
                    subscription.currentPeriodEnd?.toISOString() ?? null,
                  cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
                }
              : null
          }
        />
      </div>
    </div>
  );
}
