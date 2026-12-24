import {
  and,
  asc,
  eq,
  exists,
  gte,
  inArray,
  isNull,
  lte,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { queueEventChange } from "@/db/queries/event-callup-deliveries";
import type * as schema from "@/db/schema";
import {
  type ClubMemberRole,
  clubMembers,
  clubs,
  fixtureChanges,
  fixtureMatchSessions,
  fixtures,
  matchSessions,
  opponents,
  seasons,
  teamCategories,
  teamCategoryAssignments,
  teamMembers,
  teamStaff,
  teams,
} from "@/db/schema";
import {
  CLUB_CALENDAR_ERROR,
  ClubCalendarError,
  toClubCalendarErrorCode,
} from "@/lib/club-calendar-errors";
import { currentFootballSeason } from "@/lib/club-season";
import { classifyErrorSafely } from "@/lib/safe-error";
import type { StaffPermission } from "@/lib/staff-permissions";
import type {
  AttachTeamToClubInput,
  ChangeFixtureInput,
  ClubScopeInput,
  CreateClubWithTeamInput,
  CreateFixtureInput,
  CreateOpponentInput,
  CreateSeasonInput,
  DeleteOpponentInput,
  DeleteSeasonInput,
  FixtureScopeInput,
  LinkMatchSessionInput,
  ListClubFixturesInput,
  UpdateOpponentInput,
  UpdateSeasonInput,
} from "@/schemas/club-calendar.schema";
import type { ActionResult } from "@/types/common";

/**
 * Club calendar data access (ADR 0004/0005). Every function receives the
 * acting user's ID from the server session and derives club/team scope from
 * persisted rows. Reads filter authorization in the query that returns the
 * data; writes check it inside the same transaction, holding row locks on
 * the rows that grant it.
 */
export type ClubCalendarDb = PostgresJsDatabase<typeof schema>;
type Transaction = Parameters<Parameters<ClubCalendarDb["transaction"]>[0]>[0];
type Executor = ClubCalendarDb | Transaction;

export interface ClubSummary {
  id: number;
  name: string;
  role: ClubMemberRole;
  isOwner: boolean;
  archivedAt: string | null;
  /** Teams in this club whose registered owner is the caller. */
  ownedTeams: { id: number; name: string }[];
  /**
   * Active teams whose fixtures the caller may run: owned ones plus those
   * where the caller is staff with `fixtures.manage` (ADR 0013).
   */
  fixtureTeams: { id: number; name: string }[];
}

export interface TeamSummary {
  id: number;
  name: string;
}

export interface SeasonDto {
  id: number;
  clubId: number;
  name: string;
  startsOn: string | null;
  endsOn: string | null;
}

export interface OpponentDto {
  id: number;
  clubId: number;
  name: string;
}

/**
 * Catalog rows as listed: `fixtureCount` is the number of fixtures using the
 * row, for club admins only (who manage and delete them); `null` for other
 * members, since club membership alone does not grant access to other
 * teams' fixtures (ADR 0005).
 */
export type SeasonListItem = SeasonDto & { fixtureCount: number | null };
export type OpponentListItem = OpponentDto & { fixtureCount: number | null };

/** Calendar-only view of a fixture. No match-session or roster data. */
export interface FixtureDto {
  id: number;
  clubId: number;
  team: TeamSummary;
  season: { id: number; name: string };
  opponent: { id: number; name: string };
  competitionName: string;
  /** ISO 8601 instant (UTC). */
  startsAt: string;
  version: string;
  cancelledAt: string | null;
  linkedMatchSessionId: number | null;
  /** Presentation-only: owner of the team, or staff with `fixtures.manage`. */
  canManage: boolean;
}

const E = CLUB_CALENDAR_ERROR;

async function run<T>(
  operation: "write" | "delete",
  fn: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    return { success: true, data: await fn() };
  } catch (error) {
    const code = toClubCalendarErrorCode(error, operation);
    if (code === E.UNKNOWN_ERROR) {
      console.error("[club-calendar] unexpected error", {
        error: classifyErrorSafely(error),
      });
    }
    return { success: false, error: { code } };
  }
}

async function lockMembership(
  tx: Transaction,
  userId: string,
  clubId: number,
): Promise<{ role: ClubMemberRole } | null> {
  const [membership] = await tx
    .select({ role: clubMembers.role })
    .from(clubMembers)
    .where(and(eq(clubMembers.clubId, clubId), eq(clubMembers.userId, userId)))
    .for("share");
  return membership ?? null;
}

async function requireClubAdmin(
  tx: Transaction,
  userId: string,
  clubId: number,
  missingCode: (typeof E)[keyof typeof E] = E.CLUB_NOT_FOUND,
): Promise<void> {
  // Lock club row before clubMembers to match club-lifecycle / club-transfer lock order.
  const [club] = await tx
    .select({ archivedAt: clubs.archivedAt })
    .from(clubs)
    .where(eq(clubs.id, clubId))
    .for("share");
  const membership = await lockMembership(tx, userId, clubId);
  if (!club || !membership) throw new ClubCalendarError(missingCode);
  if (membership.role !== "admin") throw new ClubCalendarError(E.FORBIDDEN);
  if (club.archivedAt != null) throw new ClubCalendarError(E.CLUB_ARCHIVED);
}

/**
 * Whether the caller has a server-validated link to the team: a roster row
 * (`team_members`) or a staff row (`team_staff`, ADR 0006). The registered
 * owner is checked by callers through `teams.owner_id`.
 */
async function hasTeamLink(
  executor: Executor,
  userId: string,
  teamId: number,
): Promise<boolean> {
  const [roster] = await executor
    .select({ id: teamMembers.id })
    .from(teamMembers)
    .where(
      and(eq(teamMembers.teamId, teamId), eq(teamMembers.playerId, userId)),
    )
    .limit(1);
  if (roster) return true;
  const [staff] = await executor
    .select({ id: teamStaff.id })
    .from(teamStaff)
    .where(and(eq(teamStaff.teamId, teamId), eq(teamStaff.userId, userId)))
    .limit(1);
  return Boolean(staff);
}

/**
 * Locks the team and requires `teams.owner_id` to be the caller. A roster
 * row (any role, including a legacy "owner") or a `team_staff` row never
 * substitutes it.
 */
async function lockOwnedTeam(
  tx: Transaction,
  userId: string,
  teamId: number,
  strength: "share" | "update",
): Promise<{ id: number; clubId: number | null }> {
  const [team] = await tx
    .select({
      id: teams.id,
      ownerId: teams.ownerId,
      clubId: teams.clubId,
      archivedAt: teams.archivedAt,
    })
    .from(teams)
    .where(eq(teams.id, teamId))
    .for(strength);
  if (!team) throw new ClubCalendarError(E.TEAM_NOT_FOUND);
  if (team.ownerId !== userId) {
    const linked = await hasTeamLink(tx, userId, teamId);
    throw new ClubCalendarError(linked ? E.FORBIDDEN : E.TEAM_NOT_FOUND);
  }
  if (team.archivedAt != null) throw new ClubCalendarError(E.TEAM_ARCHIVED);
  return { id: team.id, clubId: team.clubId };
}

const FIXTURES_PERMISSION = "fixtures.manage" satisfies StaffPermission;

const holdsFixturesPermission = sql`${FIXTURES_PERMISSION} = ANY(${teamStaff.permissions})`;

/**
 * Whether the caller is staff with `fixtures.manage`. The staff row is locked
 * so a revocation cannot interleave with the write it authorizes.
 */
async function lockFixturesStaff(
  tx: Transaction,
  userId: string,
  teamId: number,
): Promise<boolean> {
  const [staff] = await tx
    .select({ id: teamStaff.id })
    .from(teamStaff)
    .where(
      and(
        eq(teamStaff.teamId, teamId),
        eq(teamStaff.userId, userId),
        holdsFixturesPermission,
      ),
    )
    .for("share");
  return Boolean(staff);
}

/**
 * ADR 0013 write rule for fixtures: the registered owner, or staff holding
 * `fixtures.manage`. Club membership is checked separately by the caller.
 */
async function lockFixtureTeam(
  tx: Transaction,
  userId: string,
  teamId: number,
): Promise<{ id: number; clubId: number | null }> {
  const [team] = await tx
    .select({
      id: teams.id,
      ownerId: teams.ownerId,
      clubId: teams.clubId,
      archivedAt: teams.archivedAt,
    })
    .from(teams)
    .where(eq(teams.id, teamId))
    .for("share");
  if (!team) throw new ClubCalendarError(E.TEAM_NOT_FOUND);
  if (
    team.ownerId !== userId &&
    !(await lockFixturesStaff(tx, userId, teamId))
  ) {
    const linked = await hasTeamLink(tx, userId, teamId);
    throw new ClubCalendarError(linked ? E.FORBIDDEN : E.TEAM_NOT_FOUND);
  }
  if (team.archivedAt != null) throw new ClubCalendarError(E.TEAM_ARCHIVED);
  return { id: team.id, clubId: team.clubId };
}

export type FixtureClubGrant =
  | { ok: true; added: boolean; clubId: number }
  | { ok: false; code: "TEAM_NOT_IN_CLUB" | "STAFF_NOT_CLUB_MEMBER" };

/**
 * Fixtures staff must belong to the team's club and there are no invites yet,
 * so a club admin granting the permission adds them as a plain member. Call
 * inside the transaction that grants the permission.
 */
export async function grantFixtureClubMembership(
  tx: Transaction,
  {
    actorId,
    targetId,
    teamId,
  }: { actorId: string; targetId: string; teamId: number },
): Promise<FixtureClubGrant> {
  const [team] = await tx
    .select({ clubId: teams.clubId })
    .from(teams)
    .where(eq(teams.id, teamId))
    .for("share");
  if (team?.clubId == null) return { ok: false, code: "TEAM_NOT_IN_CLUB" };
  const clubId = team.clubId;
  const [club] = await tx
    .select({ archivedAt: clubs.archivedAt })
    .from(clubs)
    .where(eq(clubs.id, clubId))
    .for("share");
  if (await lockMembership(tx, targetId, clubId)) {
    return { ok: true, added: false, clubId };
  }
  const actor = await lockMembership(tx, actorId, clubId);
  if (actor?.role !== "admin" || club?.archivedAt != null) {
    return { ok: false, code: "STAFF_NOT_CLUB_MEMBER" };
  }
  const added = await tx
    .insert(clubMembers)
    .values({ clubId, userId: targetId, role: "member" })
    .onConflictDoNothing()
    .returning({ clubId: clubMembers.clubId });
  return { ok: true, added: added.length > 0, clubId };
}

// ─── Clubs ───────────────────────────────────────────────────────────────

/**
 * Creates the club, makes the caller its admin, attaches the team and opens
 * the current football season (July–June), all in one transaction, so the
 * captain can mark the first fixture without visiting the settings.
 */
export function createClubWithTeam(
  db: ClubCalendarDb,
  userId: string,
  input: CreateClubWithTeamInput,
  options: { now?: Date } = {},
): Promise<
  ActionResult<{
    club: { id: number; name: string };
    teamId: number;
    season: SeasonDto;
  }>
> {
  return run("write", () =>
    db.transaction(async tx => {
      const team = await lockOwnedTeam(tx, userId, input.teamId, "update");
      if (team.clubId !== null) {
        throw new ClubCalendarError(E.TEAM_ALREADY_IN_CLUB);
      }
      const [club] = await tx
        .insert(clubs)
        .values({ name: input.name, ownerId: userId, createdBy: userId })
        .returning({ id: clubs.id, name: clubs.name });
      await tx
        .insert(clubMembers)
        .values({ clubId: club.id, userId, role: "admin" });
      await tx
        .update(teams)
        .set({ clubId: club.id, updatedAt: new Date() })
        .where(eq(teams.id, team.id));
      const current = currentFootballSeason(options.now);
      const [season] = await tx
        .insert(seasons)
        .values({ clubId: club.id, ...current })
        .returning(seasonColumns);
      return { club, teamId: team.id, season };
    }),
  );
}

export function attachTeamToClub(
  db: ClubCalendarDb,
  userId: string,
  input: AttachTeamToClubInput,
): Promise<ActionResult<{ clubId: number; teamId: number }>> {
  return run("write", () =>
    db.transaction(async tx => {
      await requireClubAdmin(tx, userId, input.clubId);
      const team = await lockOwnedTeam(tx, userId, input.teamId, "update");
      if (team.clubId !== null) {
        throw new ClubCalendarError(E.TEAM_ALREADY_IN_CLUB);
      }
      // The row lock above serializes concurrent attachments; the IS NULL
      // guard keeps the write itself conditional on the team being free.
      const [updated] = await tx
        .update(teams)
        .set({ clubId: input.clubId, updatedAt: new Date() })
        .where(and(eq(teams.id, team.id), isNull(teams.clubId)))
        .returning({ id: teams.id });
      if (!updated) throw new ClubCalendarError(E.TEAM_ALREADY_IN_CLUB);
      return { clubId: input.clubId, teamId: team.id };
    }),
  );
}

export async function listMyClubs(
  db: ClubCalendarDb,
  userId: string,
  options: { includeArchived?: boolean } = {},
): Promise<ActionResult<ClubSummary[]>> {
  const memberships = await db
    .select({
      id: clubs.id,
      name: clubs.name,
      ownerId: clubs.ownerId,
      archivedAt: clubs.archivedAt,
      role: clubMembers.role,
    })
    .from(clubMembers)
    .innerJoin(clubs, eq(clubs.id, clubMembers.clubId))
    .where(
      options.includeArchived
        ? eq(clubMembers.userId, userId)
        : and(eq(clubMembers.userId, userId), isNull(clubs.archivedAt)),
    )
    .orderBy(asc(clubs.name), asc(clubs.id));
  const clubIds = memberships.map(club => club.id);
  const owned = clubIds.length
    ? await db
        .select({ id: teams.id, name: teams.name, clubId: teams.clubId })
        .from(teams)
        .where(
          and(
            eq(teams.ownerId, userId),
            inArray(teams.clubId, clubIds),
            isNull(teams.archivedAt),
          ),
        )
        .orderBy(asc(teams.name))
    : [];
  const staffed = clubIds.length
    ? await db
        .select({ id: teams.id, name: teams.name, clubId: teams.clubId })
        .from(teamStaff)
        .innerJoin(teams, eq(teams.id, teamStaff.teamId))
        .where(
          and(
            eq(teamStaff.userId, userId),
            holdsFixturesPermission,
            inArray(teams.clubId, clubIds),
            isNull(teams.archivedAt),
          ),
        )
    : [];
  const manageable = [
    ...new Map([...owned, ...staffed].map(team => [team.id, team])).values(),
  ].sort((a, b) => a.name.localeCompare(b.name));
  return {
    success: true,
    data: memberships.map(club => ({
      id: club.id,
      name: club.name,
      role: club.role,
      isOwner: club.ownerId === userId,
      archivedAt: club.archivedAt ? club.archivedAt.toISOString() : null,
      ownedTeams: owned
        .filter(team => team.clubId === club.id)
        .map(({ id, name }) => ({ id, name })),
      fixtureTeams: manageable
        .filter(team => team.clubId === club.id)
        .map(({ id, name }) => ({ id, name })),
    })),
  };
}

/** Teams the caller owns that are active and not yet attached to any club. */
export async function listAttachableTeams(
  db: ClubCalendarDb,
  userId: string,
): Promise<ActionResult<TeamSummary[]>> {
  const rows = await db
    .select({ id: teams.id, name: teams.name })
    .from(teams)
    .where(
      and(
        eq(teams.ownerId, userId),
        isNull(teams.clubId),
        isNull(teams.archivedAt),
      ),
    )
    .orderBy(asc(teams.name));
  return { success: true, data: rows };
}

async function isClubMember(
  db: Executor,
  userId: string,
  clubId: number,
): Promise<boolean> {
  return (await clubRole(db, userId, clubId)) !== null;
}

async function clubRole(
  db: Executor,
  userId: string,
  clubId: number,
): Promise<ClubMemberRole | null> {
  const [membership] = await db
    .select({ role: clubMembers.role })
    .from(clubMembers)
    .where(and(eq(clubMembers.clubId, clubId), eq(clubMembers.userId, userId)))
    .limit(1);
  return membership?.role ?? null;
}

// ─── Seasons ─────────────────────────────────────────────────────────────

const seasonColumns = {
  id: seasons.id,
  clubId: seasons.clubId,
  name: seasons.name,
  startsOn: seasons.startsOn,
  endsOn: seasons.endsOn,
};

export async function listClubSeasons(
  db: ClubCalendarDb,
  userId: string,
  input: ClubScopeInput,
): Promise<ActionResult<SeasonListItem[]>> {
  const role = await clubRole(db, userId, input.clubId);
  if (!role) return { success: false, error: { code: E.CLUB_NOT_FOUND } };
  const rows = await db
    .select({
      ...seasonColumns,
      // Qualified by hand: Drizzle renders bare column names here, which the
      // correlated subquery would resolve against "fixtures".
      fixtureCount: sql<number>`(SELECT count(*)::int FROM "fixtures" AS "usage" WHERE "usage"."season_id" = "seasons"."id")`,
    })
    .from(seasons)
    .where(eq(seasons.clubId, input.clubId))
    .orderBy(sql`${seasons.startsOn} DESC NULLS LAST`, asc(seasons.name));
  return {
    success: true,
    data: rows.map(row => ({
      ...row,
      fixtureCount: role === "admin" ? row.fixtureCount : null,
    })),
  };
}

export function createSeason(
  db: ClubCalendarDb,
  userId: string,
  input: CreateSeasonInput,
): Promise<ActionResult<SeasonDto>> {
  return run("write", () =>
    db.transaction(async tx => {
      await requireClubAdmin(tx, userId, input.clubId);
      const [season] = await tx
        .insert(seasons)
        .values({
          clubId: input.clubId,
          name: input.name,
          startsOn: input.startsOn ?? null,
          endsOn: input.endsOn ?? null,
        })
        .returning(seasonColumns);
      return season;
    }),
  );
}

async function lockSeasonForAdmin(
  tx: Transaction,
  userId: string,
  seasonId: number,
): Promise<void> {
  const [season] = await tx
    .select({ clubId: seasons.clubId })
    .from(seasons)
    .where(eq(seasons.id, seasonId))
    .for("update");
  if (!season) throw new ClubCalendarError(E.SEASON_NOT_FOUND);
  await requireClubAdmin(tx, userId, season.clubId, E.SEASON_NOT_FOUND);
}

export function updateSeason(
  db: ClubCalendarDb,
  userId: string,
  input: UpdateSeasonInput,
): Promise<ActionResult<SeasonDto>> {
  return run("write", () =>
    db.transaction(async tx => {
      await lockSeasonForAdmin(tx, userId, input.seasonId);
      const [season] = await tx
        .update(seasons)
        .set({
          name: input.name,
          startsOn: input.startsOn ?? null,
          endsOn: input.endsOn ?? null,
          updatedAt: new Date(),
        })
        .where(eq(seasons.id, input.seasonId))
        .returning(seasonColumns);
      return season;
    }),
  );
}

export function deleteSeason(
  db: ClubCalendarDb,
  userId: string,
  input: DeleteSeasonInput,
): Promise<ActionResult<{ id: number }>> {
  return run("delete", () =>
    db.transaction(async tx => {
      await lockSeasonForAdmin(tx, userId, input.seasonId);
      await tx.delete(seasons).where(eq(seasons.id, input.seasonId));
      return { id: input.seasonId };
    }),
  );
}

// ─── Opponents ───────────────────────────────────────────────────────────

const opponentColumns = {
  id: opponents.id,
  clubId: opponents.clubId,
  name: opponents.name,
};

export async function listClubOpponents(
  db: ClubCalendarDb,
  userId: string,
  input: ClubScopeInput,
): Promise<ActionResult<OpponentListItem[]>> {
  const role = await clubRole(db, userId, input.clubId);
  if (!role) return { success: false, error: { code: E.CLUB_NOT_FOUND } };
  const rows = await db
    .select({
      ...opponentColumns,
      fixtureCount: sql<number>`(SELECT count(*)::int FROM "fixtures" AS "usage" WHERE "usage"."opponent_id" = "opponents"."id")`,
    })
    .from(opponents)
    .where(eq(opponents.clubId, input.clubId))
    .orderBy(asc(opponents.name));
  return {
    success: true,
    data: rows.map(row => ({
      ...row,
      fixtureCount: role === "admin" ? row.fixtureCount : null,
    })),
  };
}

export function createOpponent(
  db: ClubCalendarDb,
  userId: string,
  input: CreateOpponentInput,
): Promise<ActionResult<OpponentDto>> {
  return run("write", () =>
    db.transaction(async tx => {
      await requireClubAdmin(tx, userId, input.clubId);
      const [opponent] = await tx
        .insert(opponents)
        .values({ clubId: input.clubId, name: input.name })
        .returning(opponentColumns);
      return opponent;
    }),
  );
}

async function lockOpponentForAdmin(
  tx: Transaction,
  userId: string,
  opponentId: number,
): Promise<void> {
  const [opponent] = await tx
    .select({ clubId: opponents.clubId })
    .from(opponents)
    .where(eq(opponents.id, opponentId))
    .for("update");
  if (!opponent) throw new ClubCalendarError(E.OPPONENT_NOT_FOUND);
  await requireClubAdmin(tx, userId, opponent.clubId, E.OPPONENT_NOT_FOUND);
}

export function updateOpponent(
  db: ClubCalendarDb,
  userId: string,
  input: UpdateOpponentInput,
): Promise<ActionResult<OpponentDto>> {
  return run("write", () =>
    db.transaction(async tx => {
      await lockOpponentForAdmin(tx, userId, input.opponentId);
      const [opponent] = await tx
        .update(opponents)
        .set({ name: input.name, updatedAt: new Date() })
        .where(eq(opponents.id, input.opponentId))
        .returning(opponentColumns);
      return opponent;
    }),
  );
}

export function deleteOpponent(
  db: ClubCalendarDb,
  userId: string,
  input: DeleteOpponentInput,
): Promise<ActionResult<{ id: number }>> {
  return run("delete", () =>
    db.transaction(async tx => {
      await lockOpponentForAdmin(tx, userId, input.opponentId);
      await tx.delete(opponents).where(eq(opponents.id, input.opponentId));
      return { id: input.opponentId };
    }),
  );
}

// ─── Fixtures ────────────────────────────────────────────────────────────

/**
 * ADR 0005 read rule: the caller is a member of the fixture's club AND has
 * a server-validated link to the fixture's team (registered owner, roster
 * row or `team_staff` row). Club membership alone never grants access to a
 * team's fixtures. Writes need the registered owner or `fixtures.manage`.
 */
function readableFixture(executor: Executor, userId: string): SQL {
  const clubMembership = exists(
    executor
      .select({ one: sql`1` })
      .from(clubMembers)
      .where(
        and(
          eq(clubMembers.clubId, fixtures.clubId),
          eq(clubMembers.userId, userId),
        ),
      ),
  );
  return and(clubMembership, readableTeam(executor, userId)) as SQL;
}

// Both reads join teams. A club role alone never grants access to a team.
function readableTeam(executor: Executor, userId: string) {
  return or(
    eq(teams.ownerId, userId),
    exists(
      executor
        .select({ one: sql`1` })
        .from(teamMembers)
        .where(
          and(
            eq(teamMembers.teamId, teams.id),
            eq(teamMembers.playerId, userId),
          ),
        ),
    ),
    exists(
      executor
        .select({ one: sql`1` })
        .from(teamStaff)
        .where(
          and(eq(teamStaff.teamId, teams.id), eq(teamStaff.userId, userId)),
        ),
    ),
  );
}

export interface VisibleClubTeam extends TeamSummary {
  logoUrl: string | null;
  tags: string[];
  /** False for teams only listed because the caller owns the club. */
  access: boolean;
  archived: boolean;
}

/**
 * Members see the active teams they are linked to. The club owner also sees
 * every other team of the club, limited to name, categories and state
 * (ADR 0013): no logo, roster or way into the team.
 */
export async function listVisibleClubTeams(
  db: ClubCalendarDb,
  userId: string,
  { clubId }: ClubScopeInput,
): Promise<ActionResult<VisibleClubTeam[]>> {
  const readable = readableTeam(db, userId) as SQL;
  const rows = await db
    .select({
      id: teams.id,
      name: teams.name,
      logoUrl: teams.logoUrl,
      archivedAt: teams.archivedAt,
      access: sql<boolean>`coalesce(${readable}, false)`,
      tag: teamCategories.name,
    })
    .from(teams)
    .innerJoin(clubs, eq(clubs.id, teams.clubId))
    .innerJoin(
      clubMembers,
      and(eq(clubMembers.clubId, teams.clubId), eq(clubMembers.userId, userId)),
    )
    .leftJoin(
      teamCategoryAssignments,
      eq(teamCategoryAssignments.teamId, teams.id),
    )
    .leftJoin(
      teamCategories,
      eq(teamCategories.id, teamCategoryAssignments.categoryId),
    )
    .where(
      and(
        eq(teams.clubId, clubId),
        or(eq(clubs.ownerId, userId), and(isNull(teams.archivedAt), readable)),
      ),
    )
    .orderBy(
      asc(teams.name),
      asc(teams.id),
      asc(teamCategories.sortOrder),
      asc(teamCategories.name),
    );
  const result = new Map<number, VisibleClubTeam>();
  for (const { tag, archivedAt, ...team } of rows) {
    const item = result.get(team.id) ?? {
      ...team,
      logoUrl: team.access ? team.logoUrl : null,
      archived: archivedAt != null,
      tags: [] as string[],
    };
    if (tag) item.tags.push(tag);
    result.set(team.id, item);
  }
  return { success: true, data: [...result.values()] };
}

async function selectReadableFixtures(
  executor: Executor,
  userId: string,
  filters: SQL[],
): Promise<FixtureDto[]> {
  const rows = await executor
    .select({
      id: fixtures.id,
      clubId: fixtures.clubId,
      teamId: teams.id,
      teamName: teams.name,
      teamOwnerId: teams.ownerId,
      staffManages: sql<boolean>`${exists(
        executor
          .select({ one: sql`1` })
          .from(teamStaff)
          .where(
            and(
              eq(teamStaff.teamId, teams.id),
              eq(teamStaff.userId, userId),
              holdsFixturesPermission,
            ),
          ),
      )}`,
      teamArchivedAt: teams.archivedAt,
      clubArchivedAt: clubs.archivedAt,
      seasonId: seasons.id,
      seasonName: seasons.name,
      opponentId: opponents.id,
      opponentName: opponents.name,
      competitionName: fixtures.competitionName,
      startsAt: fixtures.startsAt,
      updatedAt: fixtures.updatedAt,
      cancelledAt: fixtures.cancelledAt,
      linkedMatchSessionId: fixtureMatchSessions.matchSessionId,
    })
    .from(fixtures)
    .innerJoin(teams, eq(teams.id, fixtures.teamId))
    .innerJoin(clubs, eq(clubs.id, fixtures.clubId))
    .innerJoin(seasons, eq(seasons.id, fixtures.seasonId))
    .innerJoin(opponents, eq(opponents.id, fixtures.opponentId))
    .leftJoin(
      fixtureMatchSessions,
      eq(fixtureMatchSessions.fixtureId, fixtures.id),
    )
    .where(and(readableFixture(executor, userId), ...filters))
    .orderBy(asc(fixtures.startsAt), asc(fixtures.id));

  return rows.map(row => ({
    id: row.id,
    clubId: row.clubId,
    team: { id: row.teamId, name: row.teamName },
    season: { id: row.seasonId, name: row.seasonName },
    opponent: { id: row.opponentId, name: row.opponentName },
    competitionName: row.competitionName,
    startsAt: row.startsAt.toISOString(),
    version: row.updatedAt.toISOString(),
    cancelledAt: row.cancelledAt?.toISOString() ?? null,
    linkedMatchSessionId: row.linkedMatchSessionId ?? null,
    canManage:
      (row.teamOwnerId === userId || row.staffManages) &&
      !row.clubArchivedAt &&
      !row.teamArchivedAt &&
      !row.cancelledAt,
  }));
}

export async function listClubFixtures(
  db: ClubCalendarDb,
  userId: string,
  input: ListClubFixturesInput,
): Promise<ActionResult<FixtureDto[]>> {
  if (!(await isClubMember(db, userId, input.clubId))) {
    return { success: false, error: { code: E.CLUB_NOT_FOUND } };
  }
  const filters: SQL[] = [eq(fixtures.clubId, input.clubId)];
  if (input.seasonId) filters.push(eq(fixtures.seasonId, input.seasonId));
  if (input.teamId) filters.push(eq(fixtures.teamId, input.teamId));
  if (input.from) filters.push(gte(fixtures.startsAt, new Date(input.from)));
  if (input.to) filters.push(lte(fixtures.startsAt, new Date(input.to)));
  return {
    success: true,
    data: await selectReadableFixtures(db, userId, filters),
  };
}

/**
 * Same FIXTURE_NOT_FOUND response for an unknown ID and for a fixture outside
 * the caller's scope.
 */
export async function getFixture(
  db: ClubCalendarDb,
  userId: string,
  input: FixtureScopeInput,
): Promise<ActionResult<FixtureDto>> {
  const [fixture] = await selectReadableFixtures(db, userId, [
    eq(fixtures.id, input.fixtureId),
  ]);
  if (!fixture) return { success: false, error: { code: E.FIXTURE_NOT_FOUND } };
  return { success: true, data: fixture };
}

async function readCreatedFixture(
  tx: Transaction,
  userId: string,
  fixtureId: number,
): Promise<FixtureDto> {
  const [fixture] = await selectReadableFixtures(tx, userId, [
    eq(fixtures.id, fixtureId),
  ]);
  if (!fixture) throw new ClubCalendarError(E.UNKNOWN_ERROR);
  return fixture;
}

/**
 * ADR 0005/0013 write rule: club member AND (registered team owner or staff
 * with `fixtures.manage`). Club scope is
 * taken from the persisted team row, never from the client. An optional
 * match-session link is created in the same transaction, so a refused link
 * leaves no fixture behind.
 */
export function createFixture(
  db: ClubCalendarDb,
  userId: string,
  input: CreateFixtureInput,
): Promise<ActionResult<FixtureDto>> {
  return run("write", () =>
    db.transaction(async tx => {
      const team = await lockFixtureTeam(tx, userId, input.teamId);
      if (team.clubId === null) {
        throw new ClubCalendarError(E.TEAM_NOT_IN_CLUB);
      }
      const [clubRow] = await tx
        .select({ archivedAt: clubs.archivedAt })
        .from(clubs)
        .where(eq(clubs.id, team.clubId))
        .for("share");
      if (!(await lockMembership(tx, userId, team.clubId))) {
        throw new ClubCalendarError(E.FORBIDDEN);
      }
      if (clubRow?.archivedAt != null) {
        throw new ClubCalendarError(E.CLUB_ARCHIVED);
      }
      const [fixture] = await tx
        .insert(fixtures)
        .values({
          clubId: team.clubId,
          teamId: team.id,
          seasonId: input.seasonId,
          opponentId: input.opponentId,
          competitionName: input.competitionName,
          startsAt: new Date(input.startsAt),
          createdBy: userId,
        })
        .returning({ id: fixtures.id });
      if (input.matchSessionId) {
        await tx.insert(fixtureMatchSessions).values({
          fixtureId: fixture.id,
          teamId: team.id,
          matchSessionId: input.matchSessionId,
        });
      }
      return readCreatedFixture(tx, userId, fixture.id);
    }),
  );
}

async function lockFixtureForManager(
  tx: Transaction,
  userId: string,
  fixtureId: number,
  writing = false,
): Promise<{ id: number; teamId: number }> {
  const [fixture] = await tx
    .select({
      id: fixtures.id,
      teamId: fixtures.teamId,
      clubId: fixtures.clubId,
      ownerId: teams.ownerId,
      teamArchivedAt: teams.archivedAt,
      clubArchivedAt: clubs.archivedAt,
      cancelledAt: fixtures.cancelledAt,
    })
    .from(fixtures)
    .innerJoin(teams, eq(teams.id, fixtures.teamId))
    .innerJoin(clubs, eq(clubs.id, fixtures.clubId))
    .where(eq(fixtures.id, fixtureId))
    .for(writing ? "no key update" : "share");
  if (!fixture) throw new ClubCalendarError(E.FIXTURE_NOT_FOUND);
  // Out-of-scope fixtures are indistinguishable from unknown ones.
  if (!(await lockMembership(tx, userId, fixture.clubId))) {
    throw new ClubCalendarError(E.FIXTURE_NOT_FOUND);
  }
  if (
    fixture.ownerId !== userId &&
    !(await lockFixturesStaff(tx, userId, fixture.teamId))
  ) {
    const linked = await hasTeamLink(tx, userId, fixture.teamId);
    throw new ClubCalendarError(linked ? E.FORBIDDEN : E.FIXTURE_NOT_FOUND);
  }
  if (fixture.clubArchivedAt != null) {
    throw new ClubCalendarError(E.CLUB_ARCHIVED);
  }
  if (fixture.teamArchivedAt != null) {
    throw new ClubCalendarError(E.TEAM_ARCHIVED);
  }
  if (fixture.cancelledAt) throw new ClubCalendarError(E.FIXTURE_CLOSED);
  return { id: fixture.id, teamId: fixture.teamId };
}

export function changeFixture(
  db: ClubCalendarDb,
  userId: string,
  input: ChangeFixtureInput,
) {
  return run("write", () =>
    db.transaction(async tx => {
      await lockFixtureForManager(tx, userId, input.fixtureId, true);
      const [existing] = await tx
        .select()
        .from(fixtures)
        .where(eq(fixtures.id, input.fixtureId))
        .limit(1);
      if (existing.updatedAt.toISOString() !== input.version)
        throw new ClubCalendarError(E.FIXTURE_CHANGED);

      const now = new Date(
        Math.max(Date.now(), existing.updatedAt.getTime() + 1),
      );
      const change =
        input.action === "cancel"
          ? { cancelledAt: now }
          : {
              opponentId: input.opponentId,
              competitionName: input.competitionName,
              startsAt: new Date(input.startsAt),
            };
      const [linked] = await tx
        .select({
          id: matchSessions.id,
          teamId: matchSessions.teamId,
          shareToken: matchSessions.shareToken,
          title: matchSessions.title,
          location: matchSessions.location,
          status: matchSessions.status,
          startsAt: matchSessions.startsAt,
          endsAt: matchSessions.endsAt,
        })
        .from(fixtureMatchSessions)
        .innerJoin(
          matchSessions,
          eq(matchSessions.id, fixtureMatchSessions.matchSessionId),
        )
        .where(eq(fixtureMatchSessions.fixtureId, existing.id))
        .for("update", { of: matchSessions });

      let retitled = false;
      if (
        linked &&
        input.action === "edit" &&
        input.opponentId !== existing.opponentId &&
        linked.status !== "completed"
      ) {
        // The callup title is free text: only the old opponent's name moves on.
        const names = await tx
          .select({ id: opponents.id, name: opponents.name })
          .from(opponents)
          .where(
            and(
              eq(opponents.clubId, existing.clubId),
              inArray(opponents.id, [existing.opponentId, input.opponentId]),
            ),
          );
        const previous = names.find(row => row.id === existing.opponentId);
        const next = names.find(row => row.id === input.opponentId);
        if (previous && next && linked.title.includes(previous.name)) {
          linked.title = linked.title.replace(previous.name, () => next.name);
          await tx
            .update(matchSessions)
            .set({ title: linked.title, updatedAt: now })
            .where(eq(matchSessions.id, linked.id));
          retitled = true;
        }
      }

      if (
        linked &&
        (input.action === "cancel" ||
          change.startsAt?.getTime() !== existing.startsAt.getTime())
      ) {
        if (linked.status === "completed")
          throw new ClubCalendarError(E.FIXTURE_CLOSED);
        if (input.action === "cancel") {
          await tx
            .update(matchSessions)
            .set({ status: "cancelled", updatedAt: now })
            .where(eq(matchSessions.id, linked.id));
          if (!["cancelled", "canceled"].includes(linked.status))
            await queueEventChange(
              tx,
              { ...linked, status: "cancelled" },
              { kind: "cancelled", actorId: userId },
            );
        } else if (change.startsAt) {
          const duration = linked.endsAt
            ? Math.max(0, linked.endsAt.getTime() - linked.startsAt.getTime())
            : null;
          const [moved] = await tx
            .update(matchSessions)
            .set({
              startsAt: change.startsAt,
              endsAt:
                duration === null
                  ? null
                  : new Date(change.startsAt.getTime() + duration),
              updatedAt: now,
            })
            .where(eq(matchSessions.id, linked.id))
            .returning();
          await queueEventChange(tx, moved, {
            kind: "changed",
            actorId: userId,
          });
        }
      } else if (linked && retitled) {
        await queueEventChange(tx, linked, {
          kind: "changed",
          actorId: userId,
        });
      }
      const [updated] = await tx
        .update(fixtures)
        .set({ ...change, updatedAt: now })
        .where(eq(fixtures.id, existing.id))
        .returning();
      const snapshot = (row: typeof existing) => ({
        opponentId: row.opponentId,
        competitionName: row.competitionName,
        startsAt: row.startsAt.toISOString(),
        cancelledAt: row.cancelledAt?.toISOString() ?? null,
      });
      await tx.insert(fixtureChanges).values({
        fixtureId: existing.id,
        actorId: userId,
        previous: snapshot(existing),
        current: snapshot(updated),
      });
      return readCreatedFixture(tx, userId, existing.id);
    }),
  );
}

/**
 * Links a callup created in the same transaction to a fixture of its team.
 * Throws `ClubCalendarError` or a unique violation, so the caller's
 * transaction rolls the new callup back.
 */
export async function linkNewCallupToFixture(
  tx: Transaction,
  userId: string,
  input: { fixtureId: number; teamId: number; matchSessionId: number },
): Promise<void> {
  const fixture = await lockFixtureForManager(tx, userId, input.fixtureId);
  if (fixture.teamId !== input.teamId) {
    throw new ClubCalendarError(E.FIXTURE_NOT_FOUND);
  }
  await tx.insert(fixtureMatchSessions).values({
    fixtureId: fixture.id,
    teamId: fixture.teamId,
    matchSessionId: input.matchSessionId,
  });
}

export function linkMatchSession(
  db: ClubCalendarDb,
  userId: string,
  input: LinkMatchSessionInput,
): Promise<ActionResult<FixtureDto>> {
  return run("write", () =>
    db.transaction(async tx => {
      const fixture = await lockFixtureForManager(tx, userId, input.fixtureId);
      // The composite FK rejects a match session of another team.
      await tx.insert(fixtureMatchSessions).values({
        fixtureId: fixture.id,
        teamId: fixture.teamId,
        matchSessionId: input.matchSessionId,
      });
      return readCreatedFixture(tx, userId, fixture.id);
    }),
  );
}

export function unlinkMatchSession(
  db: ClubCalendarDb,
  userId: string,
  input: FixtureScopeInput,
): Promise<ActionResult<FixtureDto>> {
  return run("write", () =>
    db.transaction(async tx => {
      const fixture = await lockFixtureForManager(tx, userId, input.fixtureId);
      await tx
        .delete(fixtureMatchSessions)
        .where(eq(fixtureMatchSessions.fixtureId, fixture.id));
      return readCreatedFixture(tx, userId, fixture.id);
    }),
  );
}
