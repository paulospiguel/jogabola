import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { attendance } from "./attendance";
import { matchSessions } from "./match-sessions";
import { players } from "./teams";
import { user } from "./users";

export const matchReports = pgTable(
  "match_reports",
  {
    matchSessionId: integer("match_session_id")
      .primaryKey()
      .references(() => matchSessions.id, { onDelete: "cascade" }),
    goalsFor: integer("goals_for"),
    goalsAgainst: integer("goals_against"),
    closedBy: text("closed_by").references(() => user.id, {
      onDelete: "set null",
    }),
    closedAt: timestamp("closed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  table => [
    check(
      "match_reports_score_check",
      sql`
      (${table.goalsFor} is null and ${table.goalsAgainst} is null) or
      (${table.goalsFor} between 0 and 999 and ${table.goalsAgainst} between 0 and 999
        and ${table.goalsFor} is not null and ${table.goalsAgainst} is not null)
    `,
    ),
  ],
);

export const matchReportParticipants = pgTable(
  "match_report_participants",
  {
    id: serial("id").primaryKey(),
    matchSessionId: integer("match_session_id")
      .notNull()
      .references(() => matchReports.matchSessionId, { onDelete: "cascade" }),
    attendanceId: integer("attendance_id").references(() => attendance.id, {
      onDelete: "set null",
    }),
    playerId: text("player_id").references(() => user.id, {
      onDelete: "set null",
    }),
    rosterContactId: text("roster_contact_id").references(() => players.id, {
      onDelete: "set null",
    }),
    physicalStatus: text("physical_status")
      .$type<"present" | "absent" | "unknown">()
      .notNull(),
    goals: integer("goals").notNull().default(0),
  },
  table => [
    index("match_report_participants_event_idx").on(table.matchSessionId),
    check(
      "match_report_participants_status_check",
      sql`${table.physicalStatus} in ('present', 'absent', 'unknown')`,
    ),
    check(
      "match_report_participants_goals_check",
      sql`
      ${table.goals} between 0 and 999 and (${table.goals} = 0 or ${table.physicalStatus} = 'present')
    `,
    ),
  ],
);
