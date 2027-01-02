import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { PLAN_LIMITS, type PlanTier } from "@/constants/plans";
import type * as schema from "@/db/schema";
import { matchSessions, teams } from "@/db/schema";
import { planTeamFreeze } from "@/lib/team-freeze";

type FreezeDb = Pick<PostgresJsDatabase<typeof schema>, "select" | "update">;

/**
 * Bring `teams.plan_frozen_at` in line with the owner's enforced plan. Frozen
 * teams stay in the owner's count, so freezing never frees a slot to create
 * another team. Idempotent: safe to call on every plan-sensitive request.
 */
export async function reconcileTeamFreeze(
  executor: FreezeDb,
  ownerId: string,
  tier: PlanTier,
  now = new Date(),
): Promise<void> {
  const rows = await executor
    .select({
      id: teams.id,
      frozenAt: teams.planFrozenAt,
      createdAt: teams.createdAt,
      lastEventAt: sql<Date | null>`(
        select max(${matchSessions.startsAt}) from ${matchSessions}
        where ${matchSessions.teamId} = ${teams.id}
      )`,
    })
    .from(teams)
    .where(and(eq(teams.ownerId, ownerId), isNull(teams.archivedAt)));

  const plan = planTeamFreeze(
    rows.map(row => ({
      id: row.id,
      frozen: row.frozenAt != null,
      lastActivityAt: new Date(
        Math.max(
          row.createdAt?.getTime() ?? 0,
          row.lastEventAt ? new Date(row.lastEventAt).getTime() : 0,
        ),
      ),
    })),
    PLAN_LIMITS[tier].maxTeams,
  );

  if (plan.freeze.length > 0) {
    await executor
      .update(teams)
      .set({ planFrozenAt: now })
      .where(inArray(teams.id, plan.freeze));
  }
  if (plan.unfreeze.length > 0) {
    await executor
      .update(teams)
      .set({ planFrozenAt: null })
      .where(inArray(teams.id, plan.unfreeze));
  }
}
