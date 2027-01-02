import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { user } from "./users";

/** Codes that unlock every feature for `durationDays` after redemption. */
export const coupons = pgTable("coupons", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  durationDays: integer("duration_days").notNull(),
  maxRedemptions: integer("max_redemptions").notNull().default(1),
  redeemBy: timestamp("redeem_by", { withTimezone: true }),
  note: text("note"),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const couponRedemptions = pgTable(
  "coupon_redemptions",
  {
    id: serial("id").primaryKey(),
    couponId: integer("coupon_id")
      .notNull()
      .references(() => coupons.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessEndsAt: timestamp("access_ends_at", {
      withTimezone: true,
    }).notNull(),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  table => [unique("coupon_redemptions_once").on(table.couponId, table.userId)],
);
