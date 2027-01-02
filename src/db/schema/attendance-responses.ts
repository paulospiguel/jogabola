import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { attendance } from "./attendance";
import { matchSessions } from "./match-sessions";
import { user } from "./users";

export const attendanceResponses = pgTable(
  "attendance_responses",
  {
    id: serial("id").primaryKey(),
    matchSessionId: integer("match_session_id")
      .notNull()
      .references(() => matchSessions.id, { onDelete: "cascade" }),
    attendanceId: integer("attendance_id").references(() => attendance.id, {
      onDelete: "set null",
    }),
    playerId: text("player_id").references(() => user.id, {
      onDelete: "set null",
    }),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    source: text("source")
      .$type<"self" | "guest" | "staff" | "waitlist">()
      .notNull(),
    status: text("status").notNull(),
    recordedAt: timestamp("recorded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  table => [
    index("attendance_responses_event_time_idx").on(
      table.matchSessionId,
      table.recordedAt,
    ),
  ],
);
