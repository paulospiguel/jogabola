import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { billingSubscriptions } from "@/db/schema";
import {
  getPriceId,
  isBillingConfigured,
  PAID_PLAN_TIERS,
} from "@/lib/billing/config";
import { getCachedSession } from "@/lib/get-session";
import { normalizePlanTier } from "@/lib/plan-limits";
import { BillingView } from "./_components/billing-view";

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
