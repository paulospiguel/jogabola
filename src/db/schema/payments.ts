import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { ProofRequestStatus } from "@/lib/payment-review";
import type { AiPaymentCheck } from "@/types/payments";
import { matchReservations } from "./match-sessions";
import { user } from "./users";

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    matchReservationId: integer("match_reservation_id")
      .notNull()
      .references(() => matchReservations.id, { onDelete: "cascade" }),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("EUR"),
    method: text("method").notNull(),
    status: text("status").notNull().default("pending"),
    providerReference: text("provider_reference"),
    // Tracks the latest email request independently of the payment decision.
    proofRequestStatus: text(
      "proof_request_status",
    ).$type<ProofRequestStatus>(),
    proofRequestStartedAt: timestamp("proof_request_started_at", {
      withTimezone: true,
    }),
    markedByUserId: text("marked_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    manualNote: text("manual_note"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  table => ({
    matchReservationUnique: uniqueIndex("payments_match_reservation_unique").on(
      table.matchReservationId,
    ),
  }),
);

export const paymentProofs = pgTable("payment_proofs", {
  id: serial("id").primaryKey(),
  paymentId: integer("payment_id")
    .notNull()
    .references(() => payments.id, { onDelete: "cascade" }),
  fileUrl: text("file_url").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const paymentPrechecks = pgTable("payment_prechecks", {
  id: serial("id").primaryKey(),
  paymentProofId: integer("payment_proof_id")
    .notNull()
    .references(() => paymentProofs.id, { onDelete: "cascade" }),
  decision: text("decision").notNull(),
  confidence: integer("confidence").notNull(),
  extractedAmount: integer("extracted_amount"),
  extractedDate: text("extracted_date"),
  extractedRecipient: text("extracted_recipient"),
  riskFlags: jsonb("risk_flags").$type<string[]>().default([]),
  rawCheck: jsonb("raw_check").$type<AiPaymentCheck>().notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const playerTrustEvents = pgTable("player_trust_events", {
  id: serial("id").primaryKey(),
  playerId: text("player_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  eventType: text("event_type").notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

export const restrictedPlayers = pgTable("restricted_players", {
  id: serial("id").primaryKey(),
  playerId: text("player_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  reasonCode: text("reason_code").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  expiresAt: timestamp("expires_at"),
});
