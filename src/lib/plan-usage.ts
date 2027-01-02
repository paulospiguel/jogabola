import {
  and,
  count,
  countDistinct,
  eq,
  gt,
  gte,
  inArray,
  isNull,
  lt,
  ne,
  notExists,
  notInArray,
  sql,
} from "drizzle-orm";
import { db } from "@/db/client";
import {
  teamMembershipInvitations as invitations,
  matchSessions,
  players,
  teamMembers,
  teams,
  user as userTable,
} from "@/db/schema";
import { resolveEffectivePlanTier } from "@/lib/plan-access";
import { reconcileTeamFreeze } from "@/lib/plan-freeze";
import {
  canAddPlayerToTeam,
  findEventLimitOverflow,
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
    .select({
      ownerId: teams.ownerId,
      planTier: userTable.planTier,
      trialEndsAt: userTable.trialEndsAt,
    })
    .from(teams)
    .innerJoin(userTable, eq(userTable.id, teams.ownerId))
    .where(eq(teams.id, teamId))
    .limit(1);

  if (!row || !row.ownerId) return null;
  const planTier = await resolveEffectivePlanTier(db, {
    id: row.ownerId,
    planTier: row.planTier,
    trialEndsAt: row.trialEndsAt,
  });
  await reconcileTeamFreeze(db, row.ownerId, planTier);
  return { ownerId: row.ownerId, planTier };
}

/** Count roster members and places held by legacy records or active invitations. */
export async function hasRosterCapacity(
  teamId: number,
  executor: Pick<typeof db, "select"> = db,
  invitedEmail?: string,
): Promise<boolean> {
  const plan = await getTeamOwnerPlan(teamId, executor);
  if (!plan) return false;

  const memberWithEmail = executor
    .select({ playerId: teamMembers.playerId })
    .from(teamMembers)
    .innerJoin(userTable, eq(userTable.id, teamMembers.playerId))
    .where(
      and(
        eq(teamMembers.teamId, teamId),
        sql`lower(${userTable.email}) = ${invitations.email}`,
      ),
    );
  const legacyInviteWithEmail = executor
    .select({ id: players.id })
    .from(players)
    .where(
      and(
        eq(players.teamId, teamId),
        isNull(players.userId),
        sql`lower(${players.email}) = ${invitations.email}`,
      ),
    );

  const [[members], [legacy], [reserved]] = await Promise.all([
    executor
      .select({ value: count() })
      .from(teamMembers)
      .where(eq(teamMembers.teamId, teamId)),
    executor
      .select({ value: count() })
      .from(players)
      .where(and(eq(players.teamId, teamId), isNull(players.userId))),
    executor
      .select({ value: countDistinct(invitations.email) })
      .from(invitations)
      .where(
        and(
          eq(invitations.teamId, teamId),
          eq(invitations.joinRoster, true),
          isNull(invitations.acceptedAt),
          isNull(invitations.revokedAt),
          gt(invitations.expiresAt, new Date()),
          // A person accepting or already holding a place needs no extra slot.
          invitedEmail
            ? ne(invitations.email, invitedEmail.trim().toLowerCase())
            : undefined,
          notExists(memberWithEmail),
          notExists(legacyInviteWithEmail),
        ),
      ),
  ]);

  return canAddPlayerToTeam(
    plan.planTier,
    members.value + legacy.value + reserved.value,
  );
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
