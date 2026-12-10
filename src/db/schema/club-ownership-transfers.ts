import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { clubs } from "./clubs";
import {
  TRANSFER_STATUSES,
  type TransferStatus,
} from "./team-ownership-transfers";
import { user } from "./users";

export { TRANSFER_STATUSES, type TransferStatus };

/**
 * Club ownership transfer requests (ADR 0007). Mirrors team ownership
 * transfers: SHA-256 of the invite token only, at most one `pending` request
 * per club, 7-day expiry.
 */
export const clubOwnershipTransfers = pgTable(
  "club_ownership_transfers",
  {
    id: serial("id").primaryKey(),
    clubId: integer("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    fromUserId: text("from_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    toUserId: text("to_user_id").references(() => user.id, {
      onDelete: "cascade",
    }),
    /** Lowercased, trimmed recipient email. */
    toEmail: text("to_email"),
    tokenHash: text("token_hash").notNull(),
    status: text("status").$type<TransferStatus>().notNull().default("pending"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  table => [
    uniqueIndex("club_ownership_transfers_one_pending_idx")
      .on(table.clubId)
      .where(sql`${table.status} = 'pending'`),
    uniqueIndex("club_ownership_transfers_token_hash_idx").on(table.tokenHash),
    index("club_ownership_transfers_to_user_idx").on(table.toUserId),
    index("club_ownership_transfers_to_email_idx").on(table.toEmail),
    check(
      "club_ownership_transfers_status_check",
      sql`${table.status} IN ('pending', 'accepted', 'cancelled', 'expired')`,
    ),
    check(
      "club_ownership_transfers_recipient_check",
      sql`${table.toUserId} IS NOT NULL OR ${table.toEmail} IS NOT NULL`,
    ),
  ],
);

export const CLUB_AUDIT_EVENT_TYPES = [
  "ownership_transfer_requested",
  "ownership_transfer_cancelled",
  "ownership_transfer_accepted",
  "ownership_transfer_expired",
  "club_archived",
  "club_reactivated",
] as const;

export type ClubAuditEventType = (typeof CLUB_AUDIT_EVENT_TYPES)[number];

/** Append-only audit log for club ownership and lifecycle events (ADR 0007). */
export const clubAuditEvents = pgTable(
  "club_audit_events",
  {
    id: serial("id").primaryKey(),
    clubId: integer("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    subjectUserId: text("subject_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    type: text("type").$type<ClubAuditEventType>().notNull(),
    payload: jsonb("payload")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  table => [
    index("club_audit_events_club_created_idx").on(
      table.clubId,
      table.createdAt,
    ),
    check(
      "club_audit_events_type_check",
      sql`${table.type} IN ('ownership_transfer_requested', 'ownership_transfer_cancelled', 'ownership_transfer_accepted', 'ownership_transfer_expired', 'club_archived', 'club_reactivated')`,
    ),
  ],
);
