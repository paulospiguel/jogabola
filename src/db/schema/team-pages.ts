import { integer, jsonb, pgTable } from "drizzle-orm/pg-core";
import { teams } from "./teams";

export const teamPages = pgTable("team_pages", {
  teamId: integer("team_id")
    .primaryKey()
    .references(() => teams.id, { onDelete: "cascade" }),
  draft: jsonb("draft").notNull(),
  published: jsonb("published"),
  revision: integer("revision").notNull().default(1),
});
