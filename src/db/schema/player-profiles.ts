import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./users";

/** Public, shareable player profile (ADR 0008). Closed until published. */
export const playerPublicProfiles = pgTable("player_public_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  handle: text("handle").notNull().unique(),
  isPublic: boolean("is_public").notNull().default(false),
  city: text("city"),
  instagramHandle: text("instagram_handle"),
  openToTeams: boolean("open_to_teams").notNull().default(false),
  showVerifiedHistory: boolean("show_verified_history").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const playerFollows = pgTable(
  "player_follows",
  {
    followerId: text("follower_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    followedId: text("followed_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  table => [
    primaryKey({ columns: [table.followerId, table.followedId] }),
    index("player_follows_followed_idx").on(table.followedId),
    check(
      "player_follows_not_self",
      sql`${table.followerId} <> ${table.followedId}`,
    ),
  ],
);

/** Past spells declared by the player; never presented as verified. */
export const playerCareerEntries = pgTable(
  "player_career_entries",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    teamName: text("team_name").notNull(),
    startYear: integer("start_year").notNull(),
    endYear: integer("end_year"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  table => [index("player_career_entries_user_idx").on(table.userId)],
);
