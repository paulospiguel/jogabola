import { and, desc, eq, lt, notInArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { attendance, matchSessions } from "@/db/schema";

// Only call after the viewer and the player have been scoped to this team.
export async function getCredentialAttendance(
  teamId: number,
  identity: { playerId: string } | { guestEmail: string },
) {
  const played = db
    .select({ id: attendance.id })
    .from(attendance)
    .where(
      and(
        eq(attendance.matchSessionId, matchSessions.id),
        eq(attendance.status, "confirmed"),
        "playerId" in identity
          ? eq(attendance.playerId, identity.playerId)
          : eq(attendance.guestEmail, identity.guestEmail),
      ),
    );
  // Rank all past sessions, including those without a response. The first
  // missing confirmation ends the streak. EXISTS avoids duplicate guest rows.
  const sessions = db
    .select({
      confirmed: sql<boolean>`exists (${played})`.as("confirmed"),
      rank: sql<number>`row_number() over (order by ${desc(matchSessions.startsAt)}, ${desc(matchSessions.id)})`.as(
        "rank",
      ),
    })
    .from(matchSessions)
    .where(
      and(
        eq(matchSessions.teamId, teamId),
        lt(matchSessions.startsAt, new Date()),
        notInArray(matchSessions.status, ["cancelled", "canceled"]),
      ),
    )
    .as("sessions");
  const [stats] = await db
    .select({
      games: sql<number>`(count(*) filter (where ${sessions.confirmed}))::int`,
      streak: sql<number>`coalesce((min(${sessions.rank}) filter (where not ${sessions.confirmed})) - 1, count(*))::int`,
    })
    .from(sessions);
  return stats;
}
