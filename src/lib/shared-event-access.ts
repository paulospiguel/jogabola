import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { attendance } from "@/db/schema";
import { getAuthUser } from "@/lib/action-helpers";
import { userBelongsToTeamRoster } from "@/lib/event-roster-access";
import { findGuestReservation } from "@/lib/reservation-access";
import { canViewTeam } from "@/lib/team-authz";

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
  if (actor && (await canViewTeam(actor.id, event.teamId))) return true;
  if (event.rosterOnly)
    return !!actor && (await userBelongsToTeamRoster(event.teamId, actor.id));
  if (await findGuestReservation(event.id)) return true;
  if (!actor) return false;

  return !!(await db.query.attendance.findFirst({
    columns: { id: true },
    where: and(
      eq(attendance.matchSessionId, event.id),
      eq(attendance.playerId, actor.id),
    ),
  }));
}
