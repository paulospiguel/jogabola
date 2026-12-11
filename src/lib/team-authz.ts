import { db } from "@/db/client";
import {
  accessCan,
  accessCanView,
  canViewTeamWithDb,
  canWithDb,
  getAccessibleTeamIdsWithDb,
  getTeamAccessWithDb,
  isStaffOrOwner,
  isTeamArchivedWithDb,
  isTeamOwnerWithDb,
  type TeamAccess,
  type TeamAuthzDb,
} from "@/db/queries/team-authz";
import type { StaffPermission } from "@/lib/staff-permissions";

export {
  accessCan,
  accessCanView,
  isStaffOrOwner,
  type TeamAccess,
  type TeamAuthzDb,
};

export async function getTeamAccess(
  userId: string,
  teamId: number,
  executor: TeamAuthzDb = db,
): Promise<TeamAccess> {
  return getTeamAccessWithDb(executor, userId, teamId);
}

export async function canViewTeam(
  userId: string,
  teamId: number,
  executor: TeamAuthzDb = db,
): Promise<boolean> {
  return canViewTeamWithDb(executor, userId, teamId);
}

export async function can(
  userId: string,
  teamId: number,
  p: StaffPermission,
  executor: TeamAuthzDb = db,
): Promise<boolean> {
  return canWithDb(executor, userId, teamId, p);
}

export async function isTeamOwner(
  userId: string,
  teamId: number,
  executor: TeamAuthzDb = db,
): Promise<boolean> {
  return isTeamOwnerWithDb(executor, userId, teamId);
}

export async function isTeamArchived(
  teamId: number,
  executor: TeamAuthzDb = db,
): Promise<boolean> {
  return isTeamArchivedWithDb(executor, teamId);
}

/** Teams the user can view: owned ∪ staff ∪ roster. */
export async function getAccessibleTeamIds(
  userId: string,
  executor: TeamAuthzDb = db,
): Promise<number[]> {
  return getAccessibleTeamIdsWithDb(executor, userId);
}
