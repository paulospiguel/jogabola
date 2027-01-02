import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { StaffTitle } from "@/lib/staff-permissions";
import { teams } from "./teams";
import { user } from "./users";

export const teamMembershipInvitations = pgTable(
  "team_membership_invitations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    invitedBy: text("invited_by").references(() => user.id, {
      onDelete: "set null",
    }),
    email: text("email").notNull(),
    name: text("name").notNull(),
    position: text("position"),
    tokenDigest: text("token_digest").notNull(),
    kind: text("kind").$type<"roster" | "staff">().notNull(),
    staffTitle: text("staff_title").$type<StaffTitle>(),
    joinRoster: boolean("join_roster").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    acceptedBy: text("accepted_by").references(() => user.id, {
      onDelete: "set null",
    }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  table => [
    uniqueIndex("team_membership_invitations_token_idx").on(table.tokenDigest),
    uniqueIndex("team_membership_invitations_pending_idx")
      .on(table.teamId, table.email, table.kind)
      .where(sql`${table.acceptedAt} IS NULL AND ${table.revokedAt} IS NULL`),
    index("team_membership_invitations_team_created_idx").on(
      table.teamId,
      table.createdAt,
    ),
    check(
      "team_membership_invitations_scope_check",
      sql`(${table.kind} = 'roster' AND ${table.joinRoster} AND ${table.staffTitle} IS NULL)
          OR (${table.kind} = 'staff' AND ${table.staffTitle} IS NOT NULL)`,
    ),
  ],
);
