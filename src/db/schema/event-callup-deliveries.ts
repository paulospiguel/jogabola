import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { attendance } from "./attendance";
import { user } from "./users";

export const eventCallupDeliveries = pgTable(
  "event_callup_deliveries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    attendanceId: integer("attendance_id")
      .notNull()
      .references(() => attendance.id, { onDelete: "cascade" }),
    kind: text("kind")
      .$type<
        "invitation" | "reminder" | "promotion" | "changed" | "cancelled"
      >()
      .notNull(),
    generation: integer("generation").notNull().default(0),
    requestedBy: text("requested_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    availableAt: timestamp("available_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    firstAttemptAt: timestamp("first_attempt_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  table => [
    uniqueIndex("callup_deliveries_attendance_kind_idx").on(
      table.attendanceId,
      table.kind,
      table.generation,
    ),
    index("callup_deliveries_ready_idx").on(
      table.finishedAt,
      table.availableAt,
    ),
  ],
);
