import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgTable,
  serial,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { teams } from "./teams";

export const TEAM_DISCOVERY_MIN_RADIUS_KM = 1;
export const TEAM_DISCOVERY_MAX_RADIUS_KM = 200;
export const TEAM_DISCOVERY_DEFAULT_MATCH_RADIUS_KM = 25;
export const TEAM_DISCOVERY_DEFAULT_ATHLETE_RADIUS_KM = 15;

export const teamDiscoverySettings = pgTable(
  "team_discovery_settings",
  {
    id: serial("id").primaryKey(),
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),

    // Discoverability for matches & competitions
    discoverableForMatches: boolean("discoverable_for_matches")
      .notNull()
      .default(false),
    discoverableForCompetitions: boolean("discoverable_for_competitions")
      .notNull()
      .default(false),
    matchSearchRadiusKm: integer("match_search_radius_km")
      .notNull()
      .default(TEAM_DISCOVERY_DEFAULT_MATCH_RADIUS_KM),

    // Outgoing invites and incoming match requests
    allowMatchInvites: boolean("allow_match_invites").notNull().default(true),
    acceptMatchRequests: boolean("accept_match_requests")
      .notNull()
      .default(true),

    // Discoverability for new athletes searching for teams
    discoverableForAthletes: boolean("discoverable_for_athletes")
      .notNull()
      .default(false),
    athleteSearchRadiusKm: integer("athlete_search_radius_km")
      .notNull()
      .default(TEAM_DISCOVERY_DEFAULT_ATHLETE_RADIUS_KM),
    acceptAthleteRequests: boolean("accept_athlete_requests")
      .notNull()
      .default(true),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  table => [
    uniqueIndex("team_discovery_settings_team_idx").on(table.teamId),
    check(
      "team_discovery_match_radius_check",
      sql`${table.matchSearchRadiusKm} >= 1 AND ${table.matchSearchRadiusKm} <= 200`,
    ),
    check(
      "team_discovery_athlete_radius_check",
      sql`${table.athleteSearchRadiusKm} >= 1 AND ${table.athleteSearchRadiusKm} <= 200`,
    ),
  ],
);
