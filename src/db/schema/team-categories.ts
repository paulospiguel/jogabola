import { sql } from "drizzle-orm";
import {
  boolean,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { teams } from "./teams";

export const teamCategories = pgTable(
  "team_categories",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(100),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  table => [
    uniqueIndex("team_categories_slug_unique").on(table.slug),
    uniqueIndex("team_categories_name_ci_unique").on(sql`lower(${table.name})`),
  ],
);

export const teamCategoryAssignments = pgTable(
  "team_category_assignments",
  {
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    categoryId: integer("category_id")
      .notNull()
      .references(() => teamCategories.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  table => [
    primaryKey({
      name: "team_category_assignments_pk",
      columns: [table.teamId, table.categoryId],
    }),
  ],
);
