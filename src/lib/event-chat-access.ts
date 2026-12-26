import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { attendance, matchSessions } from "@/db/schema";
import { can, isTeamArchived } from "@/lib/team-authz";

export async function isEventTeamArchived(eventId: number) {
  const event = await db.query.matchSessions.findFirst({
    columns: { teamId: true },
    where: eq(matchSessions.id, eventId),
  });
  return !event || isTeamArchived(event.teamId);
}

/** Server-only chat access check (not a Server Action: it takes an arbitrary
 * `userId`, so callers must pass the authenticated user's id).
 *
 * Access rule (ADR 0002 / CONTEXT.md): the team owner or staff with
 * `events.manage` always have access; otherwise, the user must have confirmed
 * attendance (`attendance.status === "confirmed"`), regardless of
 * `paymentRequired`. Non-confirmed/reserve/pending users see only the teaser. */
export async function canParticipateInChat(
  eventId: number,
  userId: string,
): Promise<boolean> {
  const event = await db.query.matchSessions.findFirst({
    columns: { teamId: true },
    where: eq(matchSessions.id, eventId),
  });
  if (!event) return false;

  // Owner or staff who manage events always have access.
  if (await can(userId, event.teamId, "events.manage")) return true;

  const confirmed = await db
    .select({ id: attendance.id })
    .from(attendance)
    .where(
      and(
        eq(attendance.matchSessionId, eventId),
        eq(attendance.playerId, userId),
        eq(attendance.status, "confirmed"),
      ),
    )
    .limit(1);

  return confirmed.length > 0;
}
