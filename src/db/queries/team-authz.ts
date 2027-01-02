import { and, eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type * as schema from "@/db/schema";
import { teamMembers, teamStaff, teams } from "@/db/schema";
import {
  isStaffPermission,
  isStaffTitle,
  type StaffPermission,
  type StaffTitle,
} from "@/lib/staff-permissions";

export type TeamWriteTransaction = Parameters<
  Parameters<PostgresJsDatabase<typeof schema>["transaction"]>[0]
>[0];

/** Hold before checking the actor, roster or payout state for a write.
 * Staff changes and transfers also lock this team before changing access. */
export async function lockTeamForWrite(
  tx: TeamWriteTransaction,
  teamId: number,
) {
  await tx
    .select({ id: teams.id })
    .from(teams)
    .where(eq(teams.id, teamId))
    .for("no key update");
}

export type TeamAuthzDb = Pick<PostgresJsDatabase<typeof schema>, "select">;

/**
 * Server-side team authorization. Owner comes only from `teams.owner_id`,
 * staff from `team_staff`, athletes (roster) from `team_members`.
 */
export type TeamAccess = {
  teamExists: boolean;
  isOwner: boolean;
  isAthlete: boolean;
  staff: { title: StaffTitle; permissions: StaffPermission[] } | null;
};

const NO_ACCESS: TeamAccess = {
  teamExists: false,
  isOwner: false,
  isAthlete: false,
  staff: null,
};

export async function getTeamAccessWithDb(
  executor: TeamAuthzDb,
  userId: string,
  teamId: number,
): Promise<TeamAccess> {
  const [row] = await executor
    .select({
      ownerId: teams.ownerId,
      staffTitle: teamStaff.title,
      staffPermissions: teamStaff.permissions,
      memberId: teamMembers.id,
    })
    .from(teams)
    .leftJoin(
      teamStaff,
      and(eq(teamStaff.teamId, teams.id), eq(teamStaff.userId, userId)),
    )
    .leftJoin(
      teamMembers,
      and(eq(teamMembers.teamId, teams.id), eq(teamMembers.playerId, userId)),
    )
    .where(eq(teams.id, teamId))
    .limit(1);

  if (!row) return { ...NO_ACCESS };

  const staff =
    row.staffTitle === null || row.staffTitle === undefined
      ? null
      : {
          title: isStaffTitle(row.staffTitle) ? row.staffTitle : "other",
          permissions: (row.staffPermissions ?? []).filter(isStaffPermission),
        };

  return {
    teamExists: true,
    isOwner: row.ownerId === userId,
    isAthlete: row.memberId !== null && row.memberId !== undefined,
    staff,
  };
}

export function accessCanView(a: TeamAccess): boolean {
  return a.teamExists && (a.isOwner || a.isAthlete || a.staff !== null);
}

export function accessCan(a: TeamAccess, p: StaffPermission): boolean {
  if (!a.teamExists) return false;
  if (a.isOwner) return true;
  return a.staff?.permissions.includes(p) ?? false;
}

export function isStaffOrOwner(a: TeamAccess): boolean {
  return a.teamExists && (a.isOwner || a.staff !== null);
}

export async function canViewTeamWithDb(
  executor: TeamAuthzDb,
  userId: string,
  teamId: number,
): Promise<boolean> {
  return accessCanView(await getTeamAccessWithDb(executor, userId, teamId));
}

export async function canWithDb(
  executor: TeamAuthzDb,
  userId: string,
  teamId: number,
  p: StaffPermission,
): Promise<boolean> {
  return accessCan(await getTeamAccessWithDb(executor, userId, teamId), p);
}

export async function isTeamOwnerWithDb(
  executor: TeamAuthzDb,
  userId: string,
  teamId: number,
): Promise<boolean> {
  const access = await getTeamAccessWithDb(executor, userId, teamId);
  return access.teamExists && access.isOwner;
}

/**
 * Whether the team is read-only: archived (`archived_at`) or frozen because
 * the owner's plan allows fewer active teams (`plan_frozen_at`). Write paths
 * share this guard, so a frozen team rejects writes like an archived one.
 */
export async function isTeamArchivedWithDb(
  executor: TeamAuthzDb,
  teamId: number,
): Promise<boolean> {
  const [row] = await executor
    .select({ archivedAt: teams.archivedAt, planFrozenAt: teams.planFrozenAt })
    .from(teams)
    .where(eq(teams.id, teamId))
    .limit(1);
  return Boolean(row?.archivedAt || row?.planFrozenAt);
}

/** Teams the user can view: owned ∪ staff ∪ roster. */
export async function getAccessibleTeamIdsWithDb(
  executor: TeamAuthzDb,
  userId: string,
): Promise<number[]> {
  const [owned, staff, roster] = await Promise.all([
    executor
      .select({ id: teams.id })
      .from(teams)
      .where(eq(teams.ownerId, userId)),
    executor
      .select({ id: teamStaff.teamId })
      .from(teamStaff)
      .where(eq(teamStaff.userId, userId)),
    executor
      .select({ id: teamMembers.teamId })
      .from(teamMembers)
      .where(eq(teamMembers.playerId, userId)),
  ]);

  return Array.from(
    new Set([...owned, ...staff, ...roster].map(row => row.id)),
  );
}
