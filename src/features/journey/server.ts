import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  or,
  sql,
} from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { getCareerEntries } from "@/db/queries/player-profile";
import {
  attendance,
  clubMembers,
  clubs,
  matchSessions,
  playerRatings,
  teamMembers,
  teamStaff,
  teams,
} from "@/db/schema";
import { FEATURES } from "@/lib/features";
import { getCachedSession } from "@/lib/get-session";
import { classifyErrorSafely } from "@/lib/safe-error";
import { POSITIONS } from "@/lib/self-assessment";
import { isStaffTitle } from "@/lib/staff-permissions";
import type { JourneyData, JourneyTeam } from "./model";

// Both joins are scoped to this account and unique per team. A single row can
// therefore express several roles without loading anyone else's roster.
async function currentTeams(id: string): Promise<JourneyTeam[]> {
  const owned = eq(teams.ownerId, id);
  const roster = isNotNull(teamMembers.id);
  const rows = await db
    .select({
      id: teams.id,
      name: teams.name,
      owner: sql<boolean>`${owned}`,
      athlete: sql<boolean>`${roster}`,
      staff: teamStaff.title,
    })
    .from(teams)
    .leftJoin(
      teamMembers,
      and(eq(teamMembers.teamId, teams.id), eq(teamMembers.playerId, id)),
    )
    .leftJoin(
      teamStaff,
      and(eq(teamStaff.teamId, teams.id), eq(teamStaff.userId, id)),
    )
    .where(
      and(isNull(teams.archivedAt), or(owned, roster, isNotNull(teamStaff.id))),
    )
    .orderBy(asc(teams.name), asc(teams.id));
  return rows.map(row => ({
    ...row,
    staff:
      row.staff === null ? null : isStaffTitle(row.staff) ? row.staff : "other",
  }));
}

async function currentClubs(id: string) {
  if (!FEATURES.clubCalendar) return [];
  return db
    .select({
      id: clubs.id,
      name: clubs.name,
      role: clubMembers.role,
      owner: sql<boolean>`${clubs.ownerId} = ${id}`,
    })
    .from(clubMembers)
    .innerJoin(clubs, eq(clubs.id, clubMembers.clubId))
    .where(and(eq(clubMembers.userId, id), isNull(clubs.archivedAt)))
    .orderBy(asc(clubs.name), asc(clubs.id));
}

// Group by the call-up date, never by the attendance row's last update.
// No event, team or third-party identifier is needed for historical totals.
async function yearlyConfirmations(id: string) {
  const year = sql<number>`extract(year from (${matchSessions.startsAt} at time zone 'UTC') at time zone 'Europe/Lisbon')::int`;
  return db
    .select({
      year,
      total: count(),
      games: sql<number>`count(*) filter (where ${matchSessions.eventType} = 'game')::int`,
      training: sql<number>`count(*) filter (where ${matchSessions.eventType} = 'training')::int`,
      challenges: sql<number>`count(*) filter (where ${matchSessions.eventType} = 'challenge')::int`,
    })
    .from(attendance)
    .innerJoin(matchSessions, eq(matchSessions.id, attendance.matchSessionId))
    .where(
      and(
        eq(attendance.playerId, id),
        eq(attendance.status, "confirmed"),
        inArray(matchSessions.status, ["scheduled", "confirmed", "completed"]),
        lt(matchSessions.startsAt, new Date()),
      ),
    )
    .groupBy(year)
    .orderBy(desc(year));
}

async function assessments(id: string) {
  const rows = await db
    .select({
      primaryPosition: playerRatings.primaryPosition,
      overall: playerRatings.overall,
    })
    .from(playerRatings)
    .where(eq(playerRatings.userId, id))
    .limit(1);
  return z
    .array(
      z.object({
        primaryPosition: z.enum(POSITIONS),
        overall: z.number().min(1).max(10),
      }),
    )
    .parse(rows);
}

async function read<T>(source: keyof JourneyData, request: Promise<T>) {
  try {
    return await request;
  } catch (error) {
    console.error("[journey] read failed", {
      source,
      error: classifyErrorSafely(error),
    });
    return null;
  }
}

export async function getMyJourney() {
  const session = await getCachedSession();
  if (!session?.user) return null;
  const { id, name, image } = session.user;
  const [teams, clubs, confirmations, career, ratings] = await Promise.all([
    read("teams", currentTeams(id)),
    read("clubs", currentClubs(id)),
    read("confirmations", yearlyConfirmations(id)),
    read(
      "career",
      getCareerEntries(id).then(entries =>
        entries.map(({ teamName, startYear, endYear }) => ({
          teamName,
          startYear,
          endYear,
        })),
      ),
    ),
    read("assessments", assessments(id)),
  ]);
  const data: JourneyData = {
    teams,
    clubs,
    confirmations,
    career,
    assessments: ratings,
  };
  return { name, image: image ?? null, data };
}
