import { getStripe } from "@/lib/billing/stripe";
import { processStripeEvent } from "@/lib/billing/webhook";

/**
 * Stripe webhook. Stays a Route Handler because Stripe calls it directly and
 * the signature is verified over the raw body.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) {
    return new Response("Not configured", { status: 400 });
  }

  const body = await req.text();
  let event: ReturnType<
    ReturnType<typeof getStripe>["webhooks"]["constructEvent"]
  >;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    const applied = await processStripeEvent(event);
    return Response.json({ received: true, applied });
  } catch (error) {
    console.error("[billing] webhook failed", event.id, error);
    // Non-2xx so Stripe retries; the event id was rolled back with the tx.
    return new Response("Processing failed", { status: 500 });
  }
}
