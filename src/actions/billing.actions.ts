"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { billingCustomers, billingSubscriptions } from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import { getPriceId, isBillingConfigured } from "@/lib/billing/config";
import { getBillingReturnBaseUrl, getStripe } from "@/lib/billing/stripe";
import { startCheckoutSchema } from "@/schemas/billing.schema";

const BILLING_RETURN_PATH = "/arena/billing";

async function getOrCreateCustomerId(user: {
  id: string;
  email: string;
  name: string;
}): Promise<string> {
  const [existing] = await db
    .select({ id: billingCustomers.stripeCustomerId })
    .from(billingCustomers)
    .where(eq(billingCustomers.userId, user.id))
    .limit(1);
  if (existing) return existing.id;

  const customer = await getStripe().customers.create(
    { email: user.email, name: user.name, metadata: { userId: user.id } },
    { idempotencyKey: `customer-${user.id}` },
  );
  await db
    .insert(billingCustomers)
    .values({ userId: user.id, stripeCustomerId: customer.id })
    .onConflictDoNothing();
  const [row] = await db
    .select({ id: billingCustomers.stripeCustomerId })
    .from(billingCustomers)
    .where(eq(billingCustomers.userId, user.id))
    .limit(1);
  return row?.id ?? customer.id;
}

/** Starts a Stripe Checkout for a paid plan. Access is only granted by the webhook. */
export const startCheckout = withAuthAction(
  startCheckoutSchema,
  async (user, { tier, interval }) => {
    if (!isBillingConfigured()) {
      return { success: false, error: { code: "BILLING_NOT_CONFIGURED" } };
    }
    const priceId = getPriceId(tier, interval);
    if (!priceId) {
      return { success: false, error: { code: "PRICE_NOT_CONFIGURED" } };
    }

    const [current] = await db
      .select({ status: billingSubscriptions.status })
      .from(billingSubscriptions)
      .where(eq(billingSubscriptions.userId, user.id))
      .limit(1);
    if (
      current &&
      ["active", "trialing", "past_due"].includes(current.status)
    ) {
      // Plan changes go through the customer portal, never a second subscription.
      return { success: false, error: { code: "ALREADY_SUBSCRIBED" } };
    }

    const base = getBillingReturnBaseUrl();
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      customer: await getOrCreateCustomerId(user),
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: user.id,
      automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === "true" },
      tax_id_collection: { enabled: true },
      customer_update: { name: "auto", address: "auto" },
      success_url: `${base}${BILLING_RETURN_PATH}?billing=success`,
      cancel_url: `${base}${BILLING_RETURN_PATH}?billing=cancelled`,
    });
    if (!session.url) {
      return { success: false, error: { code: "CHECKOUT_FAILED" } };
    }
    return { success: true, data: { url: session.url } };
  },
);

/** Opens the Stripe customer portal (card, invoices, cancel, plan change). */
export const openBillingPortal = withAuthAction(z.object({}), async user => {
  if (!isBillingConfigured()) {
    return { success: false, error: { code: "BILLING_NOT_CONFIGURED" } };
  }
  const [customer] = await db
    .select({ id: billingCustomers.stripeCustomerId })
    .from(billingCustomers)
    .where(eq(billingCustomers.userId, user.id))
    .limit(1);
  if (!customer) {
    return { success: false, error: { code: "NO_CUSTOMER" } };
  }
  const portal = await getStripe().billingPortal.sessions.create({
    customer: customer.id,
    return_url: `${getBillingReturnBaseUrl()}${BILLING_RETURN_PATH}`,
    ...(process.env.STRIPE_PORTAL_CONFIGURATION_ID
      ? { configuration: process.env.STRIPE_PORTAL_CONFIGURATION_ID }
      : {}),
  });
  return { success: true, data: { url: portal.url } };
});
