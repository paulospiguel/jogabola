import { eq } from "drizzle-orm";
import type Stripe from "stripe";
import { db } from "@/db/client";
import {
  billingCustomers,
  billingSubscriptions,
  billingWebhookEvents,
  user,
} from "@/db/schema";
import { getStripe } from "./stripe";
import { mirrorSubscription } from "./subscription-state";

const SUBSCRIPTION_EVENTS = new Set([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
]);

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function findUserIdByCustomer(
  tx: Tx,
  stripeCustomerId: string,
): Promise<string | null> {
  const [row] = await tx
    .select({ userId: billingCustomers.userId })
    .from(billingCustomers)
    .where(eq(billingCustomers.stripeCustomerId, stripeCustomerId))
    .limit(1)
    // Waits for an account deletion in progress, then finds no customer.
    .for("update");
  return row?.userId ?? null;
}

/**
 * Reconcile with Stripe's current state instead of trusting the event payload,
 * so late or out-of-order deliveries cannot downgrade or upgrade by mistake.
 */
async function syncSubscription(tx: Tx, subscriptionId: string) {
  const sub = await getStripe().subscriptions.retrieve(subscriptionId);
  const mirrored = mirrorSubscription(sub);
  if (!mirrored) {
    console.warn("[billing] subscription price not mapped", subscriptionId);
    return;
  }

  const userId = await findUserIdByCustomer(tx, mirrored.stripeCustomerId);
  if (!userId) {
    console.warn("[billing] unknown customer", mirrored.stripeCustomerId);
    return;
  }

  const values = {
    userId,
    stripeSubscriptionId: mirrored.stripeSubscriptionId,
    stripePriceId: mirrored.stripePriceId,
    planTier: mirrored.planTier,
    interval: mirrored.interval,
    status: mirrored.status,
    currentPeriodEnd: mirrored.currentPeriodEnd,
    cancelAtPeriodEnd: mirrored.cancelAtPeriodEnd,
    updatedAt: new Date(),
  };
  await tx
    .insert(billingSubscriptions)
    .values(values)
    .onConflictDoUpdate({ target: billingSubscriptions.userId, set: values });

  await tx
    .update(user)
    .set({ planTier: mirrored.effectivePlanTier, updatedAt: new Date() })
    .where(eq(user.id, userId));
}

/**
 * Applies a verified Stripe event. Returns false when the event was already
 * processed. The event id and the plan change commit in the same transaction.
 */
export async function processStripeEvent(
  event: Stripe.Event,
): Promise<boolean> {
  return db.transaction(async tx => {
    const inserted = await tx
      .insert(billingWebhookEvents)
      .values({ stripeEventId: event.id, type: event.type })
      .onConflictDoNothing()
      .returning({ id: billingWebhookEvents.stripeEventId });
    if (inserted.length === 0) return false;

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const subscriptionId =
        typeof session.subscription === "string"
          ? session.subscription
          : session.subscription?.id;
      if (subscriptionId) await syncSubscription(tx, subscriptionId);
    } else if (SUBSCRIPTION_EVENTS.has(event.type)) {
      const sub = event.data.object as Stripe.Subscription;
      await syncSubscription(tx, sub.id);
    }
    return true;
  });
}
