import {
  boolean,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { teams } from "./teams";
import { user } from "./users";

export const matchSessions = pgTable(
  "match_sessions",
  {
    id: serial("id").primaryKey(),
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    eventType: text("event_type").$type<"game" | "training" | "challenge">(),
    slug: text("slug").unique(),
    shareToken: uuid("share_token").defaultRandom().notNull().unique(),
    coverImageUrl: text("cover_image_url"),
    location: text("location").notNull(),
    startsAt: timestamp("starts_at").notNull(),
    endsAt: timestamp("ends_at"),
    capacity: integer("capacity"),
    status: text("status").notNull().default("scheduled"), // "scheduled" | "confirmed" | "cancelled"
    recurrence: text("recurrence").notNull().default("once"), // "once", "weekly", "monthly"
    recurrenceGroupId: text("recurrence_group_id"), // links rows generated from the same recurring series
    priceCents: integer("price_cents").default(0),
    currency: text("currency").notNull().default("EUR"),
    paymentRequired: boolean("payment_required").notNull().default(false),
    paymentDeadlineHours: integer("payment_deadline_hours"),
    rosterOnly: boolean("roster_only").notNull().default(false),
    rosterPriorityHours: integer("roster_priority_hours").default(0),
    transferRequiresProof: boolean("transfer_requires_proof")
      .notNull()
      .default(true),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  table => ({
    // Target of the composite FK that keeps fixture links within one team.
    idTeamUnique: unique("match_sessions_id_team_unique").on(
      table.id,
      table.teamId,
    ),
  }),
);

// A retry returns the original event, including for a recurring series.
export const matchCreationRequests = pgTable(
  "match_creation_requests",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    requestId: uuid("request_id").notNull(),
    eventId: integer("event_id")
      .notNull()
      .references(() => matchSessions.id, { onDelete: "cascade" }),
    fingerprint: text("fingerprint").notNull(),
  },
  table => [primaryKey({ columns: [table.userId, table.requestId] })],
);

export const matchReservations = pgTable(
  "match_reservations",
  {
    id: serial("id").primaryKey(),
    matchSessionId: integer("match_session_id")
      .notNull()
      .references(() => matchSessions.id, { onDelete: "cascade" }),
    playerId: text("player_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    guestAccessToken: text("guest_access_token"),
    guestAccessExpiresAt: timestamp("guest_access_expires_at", {
      withTimezone: true,
    }),
    status: text("status").notNull().default("reserved_unpaid"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  table => ({
    reservationIdx: uniqueIndex("match_reservations_session_player_idx").on(
      table.matchSessionId,
      table.playerId,
    ),
  }),
);
