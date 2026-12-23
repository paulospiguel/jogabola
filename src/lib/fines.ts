import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db/client";
import { fines, matchSessions, teams } from "@/db/schema";
import type { CapacityExecutor } from "@/lib/event-capacity";
import { isEnabled } from "@/lib/features";

export async function hasPendingFines(
  userId: string,
  teamId: number,
  executor: CapacityExecutor = db,
) {
  if (!isEnabled("fines")) return false;
  const [pending] = await executor
    .select({ id: fines.id })
    .from(fines)
    .innerJoin(matchSessions, eq(matchSessions.id, fines.matchSessionId))
    .innerJoin(teams, eq(teams.id, matchSessions.teamId))
    .where(
      and(
        eq(fines.playerId, userId),
        eq(matchSessions.teamId, teamId),
        eq(fines.status, "pending"),
        eq(fines.teamPolicyApplied, true),
        gt(teams.cancellationFineCents, 0),
      ),
    )
    .limit(1);
  return !!pending;
}
