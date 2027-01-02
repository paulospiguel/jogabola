import { getStripe } from "./stripe";

/** The account is being deleted under a lock, so do not wait for long. */
const REQUEST_OPTIONS = { timeout: 8_000, maxNetworkRetries: 1 };

/**
 * Deletes the Stripe customer. Stripe then cancels every subscription at once
 * and refuses new ones, including from a checkout page that is still open.
 * Invoices already issued stay in Stripe.
 *
 * Throws unless Stripe confirms, so the caller can keep the account.
 */
export async function closeStripeCustomer(stripeCustomerId: string) {
  const { customers } = getStripe();
  try {
    await customers.del(stripeCustomerId, {}, REQUEST_OPTIONS);
  } catch (error) {
    // An earlier attempt may have deleted it. An id that Stripe does not know,
    // for example from another Stripe account, must not count as cancelled.
    if ((error as { code?: unknown }).code !== "resource_missing") throw error;
    const customer = await customers.retrieve(
      stripeCustomerId,
      {},
      REQUEST_OPTIONS,
    );
    if (!customer.deleted) throw error;
  }
}
