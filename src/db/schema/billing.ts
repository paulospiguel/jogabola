import { boolean, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./users";

/** Stripe customer of the account holder. One per user. */
export const billingCustomers = pgTable("billing_customers", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  stripeCustomerId: text("stripe_customer_id").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Current state of the account holder's subscription, mirrored from Stripe. */
export const billingSubscriptions = pgTable("billing_subscriptions", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  stripeSubscriptionId: text("stripe_subscription_id").notNull().unique(),
  stripePriceId: text("stripe_price_id").notNull(),
  planTier: text("plan_tier").notNull(),
  interval: text("interval").notNull(), // "month" | "year"
  status: text("status").notNull(), // Stripe subscription status
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** Processed Stripe event ids, so repeated deliveries never apply twice. */
export const billingWebhookEvents = pgTable("billing_webhook_events", {
  stripeEventId: text("stripe_event_id").primaryKey(),
  type: text("type").notNull(),
  processedAt: timestamp("processed_at").notNull().defaultNow(),
});
