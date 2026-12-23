import {
  and,
  count,
  eq,
  gte,
  inArray,
  isNull,
  lt,
  notInArray,
} from "drizzle-orm";
import { db } from "@/db/client";
import {
  matchSessions,
  players,
  teamMembers,
  teams,
  user as userTable,
} from "@/db/schema";
import {
  canAddPlayerToTeam,
  findEventLimitOverflow,
  normalizePlanTier,
  type PlanTier,
} from "@/lib/plan-limits";

/**
 * Plan usage is billed to the team owner: staff acting on a team consume the
 * owner's quota, never their own.
 */
export async function getTeamOwnerPlan(
  teamId: number,
  executor: Pick<typeof db, "select"> = db,
): Promise<{ ownerId: string; planTier: PlanTier } | null> {
  const [row] = await executor
    .select({ ownerId: teams.ownerId, planTier: userTable.planTier })
    .from(teams)
    .innerJoin(userTable, eq(userTable.id, teams.ownerId))
    .where(eq(teams.id, teamId))
    .limit(1);

  if (!row || !row.ownerId) return null;
  return { ownerId: row.ownerId, planTier: normalizePlanTier(row.planTier) };
}

/** Roster members plus pending invites not yet linked to an account. */
export async function hasRosterCapacity(
  teamId: number,
  executor: Pick<typeof db, "select"> = db,
): Promise<boolean> {
  const plan = await getTeamOwnerPlan(teamId, executor);
  if (!plan) return false;

  const [[members], [pending]] = await Promise.all([
    executor
      .select({ value: count() })
      .from(teamMembers)
      .where(eq(teamMembers.teamId, teamId)),
    executor
      .select({ value: count() })
      .from(players)
      .where(and(eq(players.teamId, teamId), isNull(players.userId))),
  ]);

  return canAddPlayerToTeam(plan.planTier, members.value + pending.value);
}

/**
 * True when scheduling `newStarts` keeps every month within the owner's
 * monthly event limit, counted across all teams they own. Cancelled events
 * do not count.
 */
export async function hasEventCapacity(
  teamId: number,
  newStarts: readonly Date[],
  executor: Pick<typeof db, "select"> = db,
): Promise<boolean> {
  if (newStarts.length === 0) return true;
  const plan = await getTeamOwnerPlan(teamId, executor);
  if (!plan) return false;

  const times = newStarts.map(start => start.getTime());
  const first = new Date(Math.min(...times));
  const last = new Date(Math.max(...times));
  const from = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1),
  );
  const to = new Date(
    Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, 1),
  );

  const ownedTeamIds = executor
    .select({ id: teams.id })
    .from(teams)
    .where(and(eq(teams.ownerId, plan.ownerId), isNull(teams.archivedAt)));

  const existing = await executor
    .select({ startsAt: matchSessions.startsAt })
    .from(matchSessions)
    .where(
      and(
        inArray(matchSessions.teamId, ownedTeamIds),
        notInArray(matchSessions.status, ["cancelled", "canceled"]),
        gte(matchSessions.startsAt, from),
        lt(matchSessions.startsAt, to),
      ),
    );

  return (
    findEventLimitOverflow(
      plan.planTier,
      existing.map(row => row.startsAt),
      newStarts,
    ) === null
  );
}
