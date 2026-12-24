import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { attendance } from "@/db/schema";
import { getAuthUser } from "@/lib/action-helpers";
import { userBelongsToTeamRoster } from "@/lib/event-roster-access";
import { findGuestReservation } from "@/lib/reservation-access";
import { canViewTeam } from "@/lib/team-authz";

/** Who still belongs to the team, and so may open its roster-only events. */
export async function canReadRosterOnlyEvents(userId: string, teamId: number) {
  return (
    (await canViewTeam(userId, teamId)) ||
    (await userBelongsToTeamRoster(teamId, userId))
  );
}

export async function canReadSharedEvent(
  event: {
    id: number;
    teamId: number;
    rosterOnly: boolean;
    shareToken: string;
  },
  ref?: number | string,
) {
  if (!event.rosterOnly && typeof ref === "string" && ref === event.shareToken)
    return true;

  const actor = await getAuthUser();
  if (event.rosterOnly) {
    if (!actor) return false;
    if (await canReadRosterOnlyEvents(actor.id, event.teamId)) return true;
  } else {
    if (actor && (await canViewTeam(actor.id, event.teamId))) return true;
    if (await findGuestReservation(event.id)) return true;
    if (!actor) return false;
  }

  return !!(await db.query.attendance.findFirst({
    columns: { id: true },
    where: and(
      eq(attendance.matchSessionId, event.id),
      eq(attendance.playerId, actor.id),
      // After leaving the roster, a held place must stay visible to cancel it.
      event.rosterOnly
        ? inArray(attendance.status, ["confirmed", "reserve"])
        : undefined,
    ),
  }));
}
