import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./users";

export const rosterEmailUsage = pgTable("roster_email_usage", {
  ownerId: text("owner_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  month: text("month").notNull(),
  attempted: integer("attempted").notNull(),
  lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }).notNull(),
});
