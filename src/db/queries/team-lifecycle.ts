import {
  and,
  asc,
  count,
  eq,
  gt,
  inArray,
  isNull,
  ne,
  notInArray,
} from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { PAYMENT_STATUS } from "@/constants/payments";
import { accessCanView, getTeamAccessWithDb } from "@/db/queries/team-authz";
import type * as schema from "@/db/schema";
import {
  clubMembers,
  clubs,
  fixtures,
  matchReservations,
  matchSessions,
  payments,
  session as sessionTable,
  teamCategories,
  teamCategoryAssignments,
  teamStaffEvents,
  teams,
  user as userTable,
} from "@/db/schema";
import {
  evaluateTeamClosure,
  evaluateTeamReactivation,
  type TeamClosureDecision,
  type TeamClosureFacts,
  type TeamReactivationDecision,
} from "@/lib/lifecycle-policy";
import { resolveEffectivePlanTier } from "@/lib/plan-access";
import type {
  DeleteTeamPermanentlyInput,
  TeamIdScopeInput,
  UpdateTeamProfileInput,
} from "@/schemas/lifecycle.schema";
import type { ActionResult } from "@/types/common";

export type LifecycleDb = PostgresJsDatabase<typeof schema>;
type Transaction = Parameters<Parameters<LifecycleDb["transaction"]>[0]>[0];
type Executor = LifecycleDb | Transaction;

export interface TeamLifecycleStatusDto {
  team: {
    id: number;
    name: string;
    slug: string;
    location: string | null;
    description: string | null;
    category: string | null;
    homeGround: string | null;
    logoUrl: string | null;
    clubId: number | null;
    clubName: string | null;
    ownerId: string | null;
    archivedAt: string | null;
  };
  isOwner: boolean;
  canManagePage: boolean;
  facts: TeamClosureFacts | null;
  decision: TeamClosureDecision | null;
  reactivationDecision: TeamReactivationDecision;
}

const VALIDATION_PENDING_PAYMENT_STATUSES = [
  PAYMENT_STATUS.PAID_UNVERIFIED,
  PAYMENT_STATUS.REVIEW_REQUIRED,
] as const;

async function collectTeamFacts(
  executor: Executor,
  teamId: number,
  isArchived: boolean,
  now = new Date(),
): Promise<TeamClosureFacts> {
  const [
    [fixturesRow],
    [sessionsRow],
    [paymentsRow],
    [futureSessionsRow],
    [pendingPaymentsRow],
  ] = await Promise.all([
    executor
      .select({ value: count() })
      .from(fixtures)
      .where(eq(fixtures.teamId, teamId)),
    executor
      .select({ value: count() })
      .from(matchSessions)
      .where(eq(matchSessions.teamId, teamId)),
    executor
      .select({ value: count() })
      .from(payments)
      .innerJoin(
        matchReservations,
        eq(matchReservations.id, payments.matchReservationId),
      )
      .innerJoin(
        matchSessions,
        eq(matchSessions.id, matchReservations.matchSessionId),
      )
      .where(eq(matchSessions.teamId, teamId)),
    executor
      .select({ value: count() })
      .from(matchSessions)
      .where(
        and(
          eq(matchSessions.teamId, teamId),
          gt(matchSessions.startsAt, now),
          notInArray(matchSessions.status, ["cancelled", "canceled"]),
        ),
      ),
    executor
      .select({ value: count() })
      .from(payments)
      .innerJoin(
        matchReservations,
        eq(matchReservations.id, payments.matchReservationId),
      )
      .innerJoin(
        matchSessions,
        eq(matchSessions.id, matchReservations.matchSessionId),
      )
      .where(
        and(
          eq(matchSessions.teamId, teamId),
          inArray(payments.status, [...VALIDATION_PENDING_PAYMENT_STATUSES]),
        ),
      ),
  ]);

  return {
    fixturesCount: fixturesRow?.value ?? 0,
    matchSessionsCount: sessionsRow?.value ?? 0,
    paymentsCount: paymentsRow?.value ?? 0,
    futureActiveMatchSessionsCount: futureSessionsRow?.value ?? 0,
    pendingValidationPaymentsCount: pendingPaymentsRow?.value ?? 0,
    isArchived,
  };
}

export async function getTeamLifecycleStatus(
  db: LifecycleDb,
  userId: string,
  input: TeamIdScopeInput,
): Promise<ActionResult<TeamLifecycleStatusDto>> {
  const access = await getTeamAccessWithDb(db, userId, input.teamId);
  if (!accessCanView(access)) {
    return { success: false, error: { code: "TEAM_NOT_FOUND" } };
  }

  const [teamRow] = await db
    .select({
      id: teams.id,
      name: teams.name,
      slug: teams.slug,
      location: teams.location,
      description: teams.description,
      category: teams.category,
      homeGround: teams.homeGround,
      logoUrl: teams.logoUrl,
      clubId: teams.clubId,
      clubName: clubs.name,
      clubMemberId: clubMembers.userId,
      clubArchivedAt: clubs.archivedAt,
      ownerId: teams.ownerId,
      archivedAt: teams.archivedAt,
    })
    .from(teams)
    .leftJoin(
      clubMembers,
      and(eq(clubMembers.clubId, teams.clubId), eq(clubMembers.userId, userId)),
    )
    .leftJoin(clubs, eq(clubs.id, teams.clubId))
    .where(eq(teams.id, input.teamId))
    .limit(1);

  if (!teamRow) {
    return { success: false, error: { code: "TEAM_NOT_FOUND" } };
  }

  const isArchived = teamRow.archivedAt !== null;
  const { clubArchivedAt, clubMemberId, clubName, ...profile } = teamRow;
  const facts = access.isOwner
    ? await collectTeamFacts(db, input.teamId, isArchived)
    : null;
  const decision = facts ? evaluateTeamClosure(facts) : null;

  let reactivationDecision: TeamReactivationDecision = {
    canReactivate: false,
    reason: null,
  };
  if (access.isOwner) {
    const [[userRow], [activeOwnedRow]] = await Promise.all([
      db
        .select({
          planTier: userTable.planTier,
          trialEndsAt: userTable.trialEndsAt,
        })
        .from(userTable)
        .where(eq(userTable.id, userId))
        .limit(1),
      db
        .select({ value: count() })
        .from(teams)
        .where(and(eq(teams.ownerId, userId), isNull(teams.archivedAt))),
    ]);
    reactivationDecision = evaluateTeamReactivation(
      await resolveEffectivePlanTier(db, {
        id: userId,
        planTier: userRow?.planTier,
        trialEndsAt: userRow?.trialEndsAt,
      }),
      activeOwnedRow?.value ?? 0,
    );
  }

  return {
    success: true,
    data: {
      team: {
        ...profile,
        clubName: clubMemberId ? clubName : null,
        logoUrl: teamRow.logoUrl ?? null,
        archivedAt: teamRow.archivedAt
          ? teamRow.archivedAt.toISOString()
          : null,
      },
      isOwner: access.isOwner,
      canManagePage: access.isOwner && !isArchived && !clubArchivedAt,
      facts,
      decision,
      reactivationDecision,
    },
  };
}

export async function updateTeamProfile(
  db: LifecycleDb,
  userId: string,
  input: UpdateTeamProfileInput,
): Promise<ActionResult<{ id: number; name: string }>> {
  const access = await getTeamAccessWithDb(db, userId, input.teamId);
  if (!access.teamExists) {
    return { success: false, error: { code: "TEAM_NOT_FOUND" } };
  }
  if (!access.isOwner) {
    return { success: false, error: { code: "FORBIDDEN" } };
  }

  return db.transaction(async tx => {
    const [locked] = await tx
      .select({
        id: teams.id,
        name: teams.name,
        ownerId: teams.ownerId,
        archivedAt: teams.archivedAt,
      })
      .from(teams)
      .where(eq(teams.id, input.teamId))
      .for("update");

    if (!locked) return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    if (locked.ownerId !== userId) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (locked.archivedAt !== null) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    const nextName = input.name.trim();
    if (nextName !== locked.name) {
      const [duplicate] = await tx
        .select({ id: teams.id })
        .from(teams)
        .where(and(eq(teams.name, nextName), ne(teams.id, input.teamId)))
        .limit(1);
      if (duplicate) {
        return { success: false, error: { code: "TEAM_NAME_ALREADY_EXISTS" } };
      }
    }

    let nextCategorySummary = input.category?.trim() || null;
    let uniqueCategoryIds: number[] | null = null;

    if (input.categoryIds !== undefined) {
      uniqueCategoryIds = Array.from(new Set(input.categoryIds));
      const matchedCategories = uniqueCategoryIds.length
        ? await tx
            .select({
              id: teamCategories.id,
              name: teamCategories.name,
              sortOrder: teamCategories.sortOrder,
            })
            .from(teamCategories)
            .where(inArray(teamCategories.id, uniqueCategoryIds))
            .orderBy(asc(teamCategories.sortOrder), asc(teamCategories.name))
        : [];

      if (matchedCategories.length !== uniqueCategoryIds.length) {
        return { success: false, error: { code: "INVALID_CATEGORY" } };
      }

      nextCategorySummary = matchedCategories.length
        ? matchedCategories.map(c => c.name).join(", ")
        : null;
    }

    const [updated] = await tx
      .update(teams)
      .set({
        name: nextName,
        location: input.location?.trim() || null,
        description: input.description?.trim() || null,
        category: nextCategorySummary,
        homeGround: input.homeGround?.trim() || null,
        updatedAt: new Date(),
      })
      .where(eq(teams.id, input.teamId))
      .returning({ id: teams.id, name: teams.name });

    if (uniqueCategoryIds !== null) {
      await tx
        .delete(teamCategoryAssignments)
        .where(eq(teamCategoryAssignments.teamId, input.teamId));

      if (uniqueCategoryIds.length > 0) {
        await tx.insert(teamCategoryAssignments).values(
          uniqueCategoryIds.map(categoryId => ({
            teamId: input.teamId,
            categoryId,
          })),
        );
      }
    }

    return { success: true, data: updated };
  });
}

export async function deleteTeamPermanently(
  db: LifecycleDb,
  userId: string,
  input: DeleteTeamPermanentlyInput,
): Promise<ActionResult<{ deletedTeamId: number }>> {
  const access = await getTeamAccessWithDb(db, userId, input.teamId);
  if (!access.teamExists) {
    return { success: false, error: { code: "TEAM_NOT_FOUND" } };
  }
  if (!access.isOwner) {
    return { success: false, error: { code: "FORBIDDEN" } };
  }

  return db.transaction(async tx => {
    const [locked] = await tx
      .select({
        id: teams.id,
        name: teams.name,
        ownerId: teams.ownerId,
        archivedAt: teams.archivedAt,
      })
      .from(teams)
      .where(eq(teams.id, input.teamId))
      .for("update");

    if (!locked) return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    if (locked.ownerId !== userId) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (input.confirmName.trim() !== locked.name) {
      return { success: false, error: { code: "TEAM_NAME_MISMATCH" } };
    }

    const facts = await collectTeamFacts(
      tx,
      input.teamId,
      locked.archivedAt !== null,
    );
    const decision = evaluateTeamClosure(facts);
    if (!decision.canDelete) {
      return {
        success: false,
        error: {
          code:
            decision.deleteBlockReason === "ALREADY_ARCHIVED"
              ? "TEAM_ARCHIVED"
              : "TEAM_HAS_HISTORY",
        },
      };
    }

    await tx
      .update(sessionTable)
      .set({ teamId: null, updatedAt: new Date() })
      .where(eq(sessionTable.teamId, input.teamId));

    await tx.delete(teams).where(eq(teams.id, input.teamId));

    return { success: true, data: { deletedTeamId: input.teamId } };
  });
}

export async function archiveTeam(
  db: LifecycleDb,
  userId: string,
  input: TeamIdScopeInput,
): Promise<ActionResult<{ archivedAt: string }>> {
  const access = await getTeamAccessWithDb(db, userId, input.teamId);
  if (!access.teamExists) {
    return { success: false, error: { code: "TEAM_NOT_FOUND" } };
  }
  if (!access.isOwner) {
    return { success: false, error: { code: "FORBIDDEN" } };
  }

  return db.transaction(async tx => {
    const [locked] = await tx
      .select({
        id: teams.id,
        ownerId: teams.ownerId,
        archivedAt: teams.archivedAt,
      })
      .from(teams)
      .where(eq(teams.id, input.teamId))
      .for("update");

    if (!locked) return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    if (locked.ownerId !== userId) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (locked.archivedAt !== null) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    const facts = await collectTeamFacts(tx, input.teamId, false);
    const decision = evaluateTeamClosure(facts);
    if (!decision.canArchive) {
      const code = decision.archiveBlockReasons.includes("FUTURE_EVENTS")
        ? "TEAM_HAS_FUTURE_EVENTS"
        : "TEAM_HAS_PENDING_PAYMENTS";
      return { success: false, error: { code } };
    }

    const now = new Date();
    await tx
      .update(teams)
      .set({ archivedAt: now, updatedAt: now })
      .where(eq(teams.id, input.teamId));

    await tx
      .update(sessionTable)
      .set({ teamId: null, updatedAt: now })
      .where(eq(sessionTable.teamId, input.teamId));

    await tx.insert(teamStaffEvents).values({
      teamId: input.teamId,
      actorUserId: userId,
      subjectUserId: userId,
      type: "team_archived",
      payload: {},
    });

    return { success: true, data: { archivedAt: now.toISOString() } };
  });
}

export async function reactivateTeam(
  db: LifecycleDb,
  userId: string,
  input: TeamIdScopeInput,
): Promise<ActionResult<{ teamId: number }>> {
  const access = await getTeamAccessWithDb(db, userId, input.teamId);
  if (!access.teamExists) {
    return { success: false, error: { code: "TEAM_NOT_FOUND" } };
  }
  if (!access.isOwner) {
    return { success: false, error: { code: "FORBIDDEN" } };
  }

  return db.transaction(async tx => {
    const [locked] = await tx
      .select({
        id: teams.id,
        ownerId: teams.ownerId,
        archivedAt: teams.archivedAt,
      })
      .from(teams)
      .where(eq(teams.id, input.teamId))
      .for("update");

    if (!locked) return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    if (locked.ownerId !== userId) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (locked.archivedAt === null) {
      return { success: false, error: { code: "TEAM_NOT_ARCHIVED" } };
    }

    // Creation, transfer acceptance and reactivation share the same quota.
    // Read the count in a new statement after acquiring the account lock.
    const [userRow] = await tx
      .select({
        planTier: userTable.planTier,
        trialEndsAt: userTable.trialEndsAt,
      })
      .from(userTable)
      .where(eq(userTable.id, userId))
      .for("no key update");
    const [activeOwnedRow] = await tx
      .select({ value: count() })
      .from(teams)
      .where(and(eq(teams.ownerId, userId), isNull(teams.archivedAt)));

    const reactivation = evaluateTeamReactivation(
      await resolveEffectivePlanTier(tx, {
        id: userId,
        planTier: userRow?.planTier,
        trialEndsAt: userRow?.trialEndsAt,
      }),
      activeOwnedRow?.value ?? 0,
    );
    if (!reactivation.canReactivate) {
      return { success: false, error: { code: "TEAM_LIMIT_REACHED" } };
    }

    const now = new Date();
    await tx
      .update(teams)
      .set({ archivedAt: null, updatedAt: now })
      .where(eq(teams.id, input.teamId));

    await tx.insert(teamStaffEvents).values({
      teamId: input.teamId,
      actorUserId: userId,
      subjectUserId: userId,
      type: "team_reactivated",
      payload: {},
    });

    return { success: true, data: { teamId: input.teamId } };
  });
}
