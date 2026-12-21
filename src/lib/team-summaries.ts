import { and, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { teamMembers, teamPages, teamStaff, teams } from "@/db/schema";
import {
  isStaffPermission,
  isStaffTitle,
  STAFF_PERMISSIONS,
  type StaffPermission,
  type StaffTitle,
} from "@/lib/staff-permissions";
import type { TeamRole } from "@/types/teams";

/**
 * Per-team access summary for the current user. Everything here is
 * presentation-only: every mutation must authorize server-side via
 * `can()` / `isTeamOwner()` from `@/lib/team-authz`.
 */
export interface TeamAccessSummary {
  isOwner: boolean;
  isAthlete: boolean;
  staffTitle: StaffTitle | null;
  permissions: StaffPermission[];
  canManage: boolean;
  membershipRole: TeamRole;
}

type StaffRow = { teamId: number; title: string; permissions: string[] };

export interface TeamColorSummary {
  kitColor: string | null;
  accentColor: string | null;
}

function extractTeamColors(draft: unknown): TeamColorSummary {
  if (!draft || typeof draft !== "object") {
    return { kitColor: null, accentColor: null };
  }
  const record = draft as Record<string, unknown>;
  const theme =
    typeof record.theme === "string" ? record.theme : "recreational";
  const colors = record.colors as Record<string, unknown> | undefined;
  const palette = colors?.[theme];
  if (!Array.isArray(palette)) {
    return { kitColor: null, accentColor: null };
  }
  const hex = /^#[0-9a-f]{6}$/i;
  const kitColor =
    typeof palette[0] === "string" && hex.test(palette[0]) ? palette[0] : null;
  const accentColor =
    typeof palette[2] === "string" && hex.test(palette[2]) ? palette[2] : null;
  return { kitColor, accentColor };
}

export function buildTeamSummaries<
  T extends { id: number; name: string; ownerId: string | null },
>(
  userId: string,
  teamRows: readonly T[],
  memberships: {
    staff: readonly StaffRow[];
    rosterTeamIds: readonly number[];
    colorsByTeam?: ReadonlyMap<number, TeamColorSummary>;
  },
): (T & TeamAccessSummary & TeamColorSummary)[] {
  const staffByTeam = new Map(memberships.staff.map(s => [s.teamId, s]));
  const roster = new Set(memberships.rosterTeamIds);

  return teamRows
    .map(team => {
      const isOwner = team.ownerId === userId;
      const staff = staffByTeam.get(team.id) ?? null;
      const staffTitle: StaffTitle | null = staff
        ? isStaffTitle(staff.title)
          ? staff.title
          : "other"
        : null;
      const permissions: StaffPermission[] = isOwner
        ? [...STAFF_PERMISSIONS]
        : (staff?.permissions ?? []).filter(isStaffPermission);
      const membershipRole: TeamRole = isOwner
        ? "owner"
        : staff
          ? "staff"
          : "player";
      const colors = memberships.colorsByTeam?.get(team.id) ?? {
        kitColor: null,
        accentColor: null,
      };

      return {
        ...team,
        isOwner,
        isAthlete: roster.has(team.id),
        staffTitle,
        permissions,
        canManage: isOwner || staff !== null,
        membershipRole,
        kitColor: colors.kitColor,
        accentColor: colors.accentColor,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Teams the user can view (owned ∪ staff ∪ roster), with access summaries. */
export async function listMyTeamSummaries(
  userId: string,
  options: { includeArchived?: boolean; archivedOnly?: boolean } = {},
) {
  const [owned, staff, roster] = await Promise.all([
    db.select({ id: teams.id }).from(teams).where(eq(teams.ownerId, userId)),
    db
      .select({
        teamId: teamStaff.teamId,
        title: teamStaff.title,
        permissions: teamStaff.permissions,
      })
      .from(teamStaff)
      .where(eq(teamStaff.userId, userId)),
    db
      .select({ teamId: teamMembers.teamId })
      .from(teamMembers)
      .where(eq(teamMembers.playerId, userId)),
  ]);

  const teamIds = Array.from(
    new Set([
      ...owned.map(row => row.id),
      ...staff.map(row => row.teamId),
      ...roster.map(row => row.teamId),
    ]),
  );
  if (teamIds.length === 0) return [];

  const archiveFilter = options.archivedOnly
    ? isNotNull(teams.archivedAt)
    : options.includeArchived
      ? undefined
      : isNull(teams.archivedAt);

  const [teamRows, pageRows] = await Promise.all([
    db
      .select()
      .from(teams)
      .where(
        archiveFilter
          ? and(inArray(teams.id, teamIds), archiveFilter)
          : inArray(teams.id, teamIds),
      ),
    db
      .select({ teamId: teamPages.teamId, draft: teamPages.draft })
      .from(teamPages)
      .where(inArray(teamPages.teamId, teamIds))
      .catch(() => []),
  ]);

  const colorsByTeam = new Map<number, TeamColorSummary>(
    pageRows.map(row => [row.teamId, extractTeamColors(row.draft)]),
  );

  return buildTeamSummaries(userId, teamRows, {
    staff,
    rosterTeamIds: roster.map(row => row.teamId),
    colorsByTeam,
  });
}
