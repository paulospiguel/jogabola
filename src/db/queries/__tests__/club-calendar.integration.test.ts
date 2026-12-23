import { randomUUID } from "node:crypto";
import path from "node:path";
import { sql as drizzleSql } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";
import * as calendar from "../club-calendar";
import { createMatchSessionsWithPayout } from "../match-sessions";
import { getTeamLifecycleStatus } from "../team-lifecycle";

// The code under test receives the disposable database through its input.
vi.mock("@/db/client", () => ({ db: {} }));

/**
 * ADR 0004/0005 "Verificação" against a real PostgreSQL. Runs only when
 * JOGABOLA_TEST_DATABASE_URL points to the admin database of a disposable
 * local server; a throwaway database is created and dropped.
 */
const adminUrl = process.env.JOGABOLA_TEST_DATABASE_URL;
const localHosts = new Set(["localhost", "127.0.0.1", "[::1]", "postgres"]);
const enabled = Boolean(adminUrl && localHosts.has(new URL(adminUrl).hostname));

const CREATED_AT = new Date("2026-11-26T12:00:00Z");

const U = {
  capA: "it-cap-a",
  athleteA: "it-athlete-a",
  athleteNoClub: "it-athlete-no-club",
  memberNoTeam: "it-member-no-team",
  staffA: "it-staff-a",
  staffOnlyA: "it-staff-only-a",
  rosterOwnerA: "it-roster-owner-a",
  adminA2: "it-admin-a2",
  capB: "it-cap-b",
  memberB: "it-member-b",
  outsider: "it-outsider",
} as const;

describe.skipIf(!enabled)("club calendar authorization (PostgreSQL)", () => {
  const dbName = `jogabola_it_${randomUUID().replaceAll("-", "")}`;
  let admin: ReturnType<typeof postgres>;
  let client: ReturnType<typeof postgres>;
  let db: calendar.ClubCalendarDb;
  const ids = {} as Record<
    | "teamA"
    | "teamA2"
    | "teamFree"
    | "teamB"
    | "clubA"
    | "clubB"
    | "sessionA"
    | "sessionA2"
    | "sessionB"
    | "seasonA"
    | "seasonB"
    | "opponentA"
    | "opponentB"
    | "fixtureA",
    number
  >;

  async function insertTeam(slug: string, ownerId: string) {
    const [team] = await client<{ id: number }[]>`
      INSERT INTO teams (name, slug, owner_id) VALUES (${slug}, ${slug}, ${ownerId}) RETURNING id
    `;
    return team.id;
  }

  async function insertSession(teamId: number) {
    const [session] = await client<{ id: number }[]>`
      INSERT INTO match_sessions (team_id, title, location, starts_at)
      VALUES (${teamId}, 'Convocatória', 'Lisboa', '2026-12-05 10:00:00') RETURNING id
    `;
    return session.id;
  }

  async function addMember(clubId: number, userId: string, role: string) {
    await client`INSERT INTO club_members (club_id, user_id, role) VALUES (${clubId}, ${userId}, ${role})`;
  }

  function unwrap<T>(result: { success: true; data: T } | { success: false }) {
    if (!result.success) throw new Error(JSON.stringify(result));
    return result.data;
  }

  const fixtureInput = () => ({
    teamId: ids.teamA,
    seasonId: ids.seasonA,
    opponentId: ids.opponentA,
    competitionName: "Distrital",
    startsAt: "2026-12-06T15:00:00Z",
  });

  beforeAll(async () => {
    admin = postgres(adminUrl as string, { max: 1 });
    await admin.unsafe(`CREATE DATABASE "${dbName}"`);
    const url = new URL(adminUrl as string);
    url.pathname = `/${dbName}`;
    client = postgres(url.toString(), { max: 4, onnotice: () => {} });
    const migrations = readMigrationFiles({
      migrationsFolder: path.resolve(__dirname, "../../migrations/current"),
    });
    await client.begin(async tx => {
      for (const migration of migrations) {
        for (const statement of migration.sql) {
          if (statement.trim()) await tx.unsafe(statement);
        }
      }
    });
    db = drizzle(client, { schema });

    for (const id of Object.values(U)) {
      await client`INSERT INTO "user" (id, name, email) VALUES (${id}, ${id}, ${`${id}@example.test`})`;
    }
    ids.teamA = await insertTeam("it-team-a", U.capA);
    ids.teamA2 = await insertTeam("it-team-a2", U.capA);
    ids.teamFree = await insertTeam("it-team-free", U.capA);
    ids.teamB = await insertTeam("it-team-b", U.capB);
    for (const [userId, role] of [
      [U.capA, "owner"],
      [U.athleteA, "player"],
      [U.athleteNoClub, "player"],
      [U.staffA, "player"],
      [U.rosterOwnerA, "owner"],
    ]) {
      await client`INSERT INTO team_members (team_id, player_id, role) VALUES (${ids.teamA}, ${userId}, ${role})`;
    }
    // Staff member (ADR 0006), also on the roster: reads, never writes.
    await client`
      INSERT INTO team_staff (team_id, user_id, title, permissions)
      VALUES (${ids.teamA}, ${U.staffA}, 'coach', ARRAY['events.manage'])
    `;
    // Staff member who is not on the roster: reads, never writes.
    await client`
      INSERT INTO team_staff (team_id, user_id, title, permissions)
      VALUES (${ids.teamA}, ${U.staffOnlyA}, 'coach', ARRAY['events.manage'])
    `;
    ids.sessionA = await insertSession(ids.teamA);
    ids.sessionA2 = await insertSession(ids.teamA);
    ids.sessionB = await insertSession(ids.teamB);
  }, 60_000);

  afterAll(async () => {
    await client?.end({ timeout: 5 });
    if (admin) {
      await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
      await admin.end({ timeout: 5 });
    }
  });

  it("creates a club atomically with a team owned by the caller", async () => {
    await expect(
      calendar.createClubWithTeam(db, U.athleteA, {
        name: "Clube A",
        teamId: ids.teamA,
      }),
    ).resolves.toEqual({ success: false, error: { code: "FORBIDDEN" } });
    await expect(
      calendar.createClubWithTeam(db, U.outsider, {
        name: "Clube A",
        teamId: ids.teamA,
      }),
    ).resolves.toEqual({ success: false, error: { code: "TEAM_NOT_FOUND" } });

    const created = unwrap(
      await calendar.createClubWithTeam(
        db,
        U.capA,
        { name: "Clube A", teamId: ids.teamA },
        { now: CREATED_AT },
      ),
    );
    ids.clubA = created.club.id;
    // The current football season is opened together with the club.
    expect(created.season).toEqual({
      id: expect.any(Number),
      clubId: ids.clubA,
      name: "2026/27",
      startsOn: "2026-07-01",
      endsOn: "2027-06-30",
    });
    ids.seasonA = created.season.id;
    const createdB = unwrap(
      await calendar.createClubWithTeam(
        db,
        U.capB,
        { name: "Clube B", teamId: ids.teamB },
        { now: CREATED_AT },
      ),
    );
    ids.clubB = createdB.club.id;
    ids.seasonB = createdB.season.id;

    await expect(
      calendar.createClubWithTeam(db, U.capA, {
        name: "Outro",
        teamId: ids.teamA,
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "TEAM_ALREADY_IN_CLUB" },
    });
    const [{ count }] = await client<
      { count: number }[]
    >`SELECT count(*)::int FROM clubs`;
    expect(count).toBe(2);
    // A refused creation leaves no season behind either.
    const [{ count: seasonCount }] = await client<
      { count: number }[]
    >`SELECT count(*)::int FROM seasons`;
    expect(seasonCount).toBe(2);

    const clubs = unwrap(await calendar.listMyClubs(db, U.capA));
    expect(clubs).toEqual([
      {
        id: ids.clubA,
        name: "Clube A",
        role: "admin",
        isOwner: true,
        archivedAt: null,
        ownedTeams: [{ id: ids.teamA, name: "it-team-a" }],
        fixtureTeams: [{ id: ids.teamA, name: "it-team-a" }],
      },
    ]);

    await addMember(ids.clubA, U.athleteA, "member");
    await addMember(ids.clubA, U.athleteNoClub, "member");
    await addMember(ids.clubA, U.memberNoTeam, "member");
    await addMember(ids.clubA, U.staffA, "member");
    await addMember(ids.clubA, U.staffOnlyA, "member");
    await addMember(ids.clubA, U.rosterOwnerA, "member");
    await addMember(ids.clubA, U.adminA2, "admin");
    await addMember(ids.clubB, U.memberB, "member");
  });

  it("attaches a free team only for a club admin who owns the team", async () => {
    await expect(
      calendar.attachTeamToClub(db, U.capB, {
        clubId: ids.clubA,
        teamId: ids.teamB,
      }),
    ).resolves.toEqual({ success: false, error: { code: "CLUB_NOT_FOUND" } });
    await expect(
      calendar.attachTeamToClub(db, U.athleteA, {
        clubId: ids.clubA,
        teamId: ids.teamA2,
      }),
    ).resolves.toEqual({ success: false, error: { code: "FORBIDDEN" } });
    await expect(
      calendar.attachTeamToClub(db, U.adminA2, {
        clubId: ids.clubA,
        teamId: ids.teamA2,
      }),
    ).resolves.toEqual({ success: false, error: { code: "TEAM_NOT_FOUND" } });

    unwrap(
      await calendar.attachTeamToClub(db, U.capA, {
        clubId: ids.clubA,
        teamId: ids.teamA2,
      }),
    );
    expect(unwrap(await calendar.listAttachableTeams(db, U.capA))).toEqual([
      { id: ids.teamFree, name: "it-team-free" },
    ]);
  });

  it("lists visible teams even before the first fixture and requires both links", async () => {
    const visible = async (actor: string) =>
      unwrap(
        await calendar.listVisibleClubTeams(db, actor, { clubId: ids.clubA }),
      );
    const first = {
      id: ids.teamA,
      name: "it-team-a",
      logoUrl: null,
      tags: [],
      access: true,
      archived: false,
    };
    expect(await visible(U.capA)).toEqual([
      first,
      expect.objectContaining({ id: ids.teamA2 }),
    ]);
    for (const actor of [U.athleteA, U.staffA, U.staffOnlyA]) {
      expect(await visible(actor)).toEqual([first]);
    }
    for (const actor of [U.adminA2, U.memberNoTeam, U.capB, U.outsider]) {
      expect(await visible(actor)).toEqual([]);
    }
    await client`DELETE FROM club_members WHERE club_id=${ids.clubA} AND user_id=${U.athleteNoClub}`;
    try {
      expect(await visible(U.athleteNoClub)).toEqual([]);
      const profile = async (actor: string) =>
        unwrap(await getTeamLifecycleStatus(db, actor, { teamId: ids.teamA }))
          .team;
      expect((await profile(U.athleteNoClub)).clubName).toBeNull();
      expect((await profile(U.athleteA)).clubName).toBe("Clube A");
      for (const actor of [U.athleteNoClub, U.athleteA, U.staffA]) {
        expect(
          unwrap(
            await getTeamLifecycleStatus(db, actor, { teamId: ids.teamA }),
          ),
        ).toMatchObject({ facts: null, decision: null, canManagePage: false });
      }
      expect(
        unwrap(await getTeamLifecycleStatus(db, U.capA, { teamId: ids.teamA })),
      ).toMatchObject({
        canManagePage: true,
        facts: expect.any(Object),
        decision: expect.any(Object),
      });
    } finally {
      await addMember(ids.clubA, U.athleteNoClub, "member");
    }
  });

  it("keeps an archived club readable, omits archived teams and groups tags by team", async () => {
    const [{ id }] = await client<
      { id: number }[]
    >`INSERT INTO team_categories(name,slug) VALUES ('Juniors QA','juniors-qa') RETURNING id`;
    await client`INSERT INTO team_category_assignments(team_id,category_id) VALUES (${ids.teamA},${id})`;
    await client`UPDATE teams SET archived_at=now() WHERE id=${ids.teamA2}`;
    await client`UPDATE clubs SET archived_at=now() WHERE id=${ids.clubA}`;
    try {
      expect(
        unwrap(await getTeamLifecycleStatus(db, U.capA, { teamId: ids.teamA }))
          .canManagePage,
      ).toBe(false);
      expect(
        unwrap(
          await calendar.listVisibleClubTeams(db, U.capA, {
            clubId: ids.clubA,
          }),
        ),
      ).toEqual([
        {
          id: ids.teamA,
          name: "it-team-a",
          logoUrl: null,
          tags: ["Juniors QA"],
          access: true,
          archived: false,
        },
        // The owner also sees the state of archived teams (ADR 0013).
        expect.objectContaining({ id: ids.teamA2, archived: true }),
      ]);
    } finally {
      await client`UPDATE teams SET archived_at=NULL WHERE id=${ids.teamA2}`;
      await client`UPDATE clubs SET archived_at=NULL WHERE id=${ids.clubA}`;
      await client`DELETE FROM team_categories WHERE id=${id}`;
    }
  });

  it("keeps the original roster, staff, match, payment and proof when attaching a team", async () => {
    const teamId = await insertTeam("it-history", U.adminA2);
    const clubId = ids.clubA;
    const eventId = await insertSession(teamId);
    await client`INSERT INTO team_members (team_id, player_id) VALUES (${teamId}, ${U.athleteA})`;
    await client`INSERT INTO team_staff (team_id, user_id, title, permissions)
      VALUES (${teamId}, ${U.staffA}, 'coach', ARRAY['events.manage'])`;
    const [reservation] =
      await client`INSERT INTO match_reservations (match_session_id, player_id)
      VALUES (${eventId}, ${U.athleteA}) RETURNING id`;
    const [payment] =
      await client`INSERT INTO payments (match_reservation_id, amount_cents, method)
      VALUES (${reservation.id}, 450, 'transfer') RETURNING id`;
    await client`INSERT INTO payment_proofs (payment_id, file_url)
      VALUES (${payment.id}, 'https://example.test/receipt')`;
    const history = () => client`
      SELECT t.id, t.owner_id, m.player_id, s.user_id, s.permissions, e.id AS event_id,
             r.id AS reservation_id, p.id AS payment_id, p.amount_cents, f.id AS proof_id, f.file_url,
             (SELECT count(*) FROM teams WHERE owner_id=t.owner_id AND archived_at IS NULL) AS quota
      FROM teams t
      JOIN team_members m ON m.team_id=t.id
      JOIN team_staff s ON s.team_id=t.id
      JOIN match_sessions e ON e.team_id=t.id
      JOIN match_reservations r ON r.match_session_id=e.id AND r.player_id=m.player_id
      JOIN payments p ON p.match_reservation_id=r.id
      JOIN payment_proofs f ON f.payment_id=p.id
      WHERE t.id=${teamId}`;
    const before = await history();
    expect(before).toHaveLength(1);
    expect(
      unwrap(
        await calendar.attachTeamToClub(db, U.adminA2, { teamId, clubId }),
      ),
    ).toEqual({ clubId, teamId });
    expect(await history()).toEqual(before);
  });

  it("rejects archived teams and clubs before attaching and leaves the team independent", async () => {
    const teamId = await insertTeam("it-archive", U.capA);
    const [{ id: clubId }] =
      await client`INSERT INTO clubs (name, owner_id, archived_at)
      VALUES ('Archived', ${U.capA}, now()) RETURNING id`;
    await addMember(clubId, U.capA, "admin");
    const attach = () =>
      calendar.attachTeamToClub(db, U.capA, { teamId, clubId });
    expect(await attach()).toEqual({
      success: false,
      error: { code: "CLUB_ARCHIVED" },
    });
    await client`UPDATE clubs SET archived_at=NULL WHERE id=${clubId}`;
    await client`UPDATE teams SET archived_at=now() WHERE id=${teamId}`;
    expect(await attach()).toEqual({
      success: false,
      error: { code: "TEAM_ARCHIVED" },
    });
    expect(await client`SELECT club_id FROM teams WHERE id=${teamId}`).toEqual([
      { club_id: null },
    ]);
  });

  it("serializes concurrent attachments of the same free team", async () => {
    const [{ id: clubC }] = await client<
      { id: number }[]
    >`INSERT INTO clubs (name, owner_id) VALUES ('Clube C', ${U.capA}) RETURNING id`;
    await addMember(clubC, U.capA, "admin");

    const results = await Promise.all([
      calendar.attachTeamToClub(db, U.capA, {
        clubId: ids.clubA,
        teamId: ids.teamFree,
      }),
      calendar.attachTeamToClub(db, U.capA, {
        clubId: clubC,
        teamId: ids.teamFree,
      }),
    ]);
    expect(results.filter(result => result.success)).toHaveLength(1);
    expect(results.find(result => !result.success)).toEqual({
      success: false,
      error: { code: "TEAM_ALREADY_IN_CLUB" },
    });
  });

  it("lets only club admins manage seasons and opponents", async () => {
    ids.opponentA = unwrap(
      await calendar.createOpponent(db, U.adminA2, {
        clubId: ids.clubA,
        name: "Adversário A",
      }),
    ).id;
    ids.opponentB = unwrap(
      await calendar.createOpponent(db, U.capB, {
        clubId: ids.clubB,
        name: "Adversário B",
      }),
    ).id;

    await expect(
      calendar.createSeason(db, U.athleteA, { clubId: ids.clubA, name: "X1" }),
    ).resolves.toEqual({ success: false, error: { code: "FORBIDDEN" } });
    await expect(
      calendar.createSeason(db, U.memberB, { clubId: ids.clubA, name: "X1" }),
    ).resolves.toEqual({ success: false, error: { code: "CLUB_NOT_FOUND" } });
    await expect(
      calendar.createSeason(db, U.capA, { clubId: ids.clubA, name: "2026/27" }),
    ).resolves.toEqual({
      success: false,
      error: { code: "SEASON_NAME_TAKEN" },
    });
    await expect(
      calendar.createOpponent(db, U.capA, {
        clubId: ids.clubA,
        name: "Adversário A",
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "OPPONENT_NAME_TAKEN" },
    });
    // Uniqueness ignores letter case, on create and on rename.
    await expect(
      calendar.createOpponent(db, U.capA, {
        clubId: ids.clubA,
        name: "ADVERSÁRIO a",
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "OPPONENT_NAME_TAKEN" },
    });
    const spareSeason = unwrap(
      await calendar.createSeason(db, U.capA, {
        clubId: ids.clubA,
        name: "Torneio Verão",
      }),
    );
    await expect(
      calendar.updateSeason(db, U.capA, {
        seasonId: spareSeason.id,
        name: "2026/27",
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "SEASON_NAME_TAKEN" },
    });
    await expect(
      calendar.createSeason(db, U.capA, {
        clubId: ids.clubA,
        name: "torneio VERÃO",
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "SEASON_NAME_TAKEN" },
    });
    unwrap(
      await calendar.deleteSeason(db, U.capA, { seasonId: spareSeason.id }),
    );
    // Another club's admin cannot see or change club A's rows.
    await expect(
      calendar.updateSeason(db, U.capB, { seasonId: ids.seasonA, name: "Z" }),
    ).resolves.toEqual({
      success: false,
      error: { code: "SEASON_NOT_FOUND" },
    });
    await expect(
      calendar.deleteOpponent(db, U.capB, { opponentId: ids.opponentA }),
    ).resolves.toEqual({
      success: false,
      error: { code: "OPPONENT_NOT_FOUND" },
    });
    await expect(
      calendar.listClubSeasons(db, U.memberB, { clubId: ids.clubA }),
    ).resolves.toEqual({ success: false, error: { code: "CLUB_NOT_FOUND" } });
    expect(
      unwrap(
        await calendar.listClubSeasons(db, U.athleteA, { clubId: ids.clubA }),
      ),
    ).toEqual([
      {
        id: ids.seasonA,
        clubId: ids.clubA,
        name: "2026/27",
        startsOn: "2026-07-01",
        endsOn: "2027-06-30",
        // Usage counts are for club admins only.
        fixtureCount: null,
      },
    ]);
  });

  it("creates fixtures only for a club member who owns the team", async () => {
    for (const userId of [
      U.athleteA,
      U.staffA,
      U.staffOnlyA, // staff off the roster reads but never writes
      U.rosterOwnerA, // a roster "owner" role does not replace teams.owner_id
    ]) {
      await expect(
        calendar.createFixture(db, userId, fixtureInput()),
      ).resolves.toEqual({ success: false, error: { code: "FORBIDDEN" } });
    }
    await expect(
      calendar.createFixture(db, U.adminA2, fixtureInput()),
    ).resolves.toEqual({ success: false, error: { code: "TEAM_NOT_FOUND" } });
    await expect(
      calendar.createFixture(db, U.capA, {
        ...fixtureInput(),
        seasonId: ids.seasonB,
      }),
    ).resolves.toEqual({ success: false, error: { code: "SEASON_NOT_FOUND" } });
    await expect(
      calendar.createFixture(db, U.capA, {
        ...fixtureInput(),
        opponentId: ids.opponentB,
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "OPPONENT_NOT_FOUND" },
    });

    const standalone = unwrap(
      await calendar.createFixture(db, U.capA, fixtureInput()),
    );
    expect(standalone.linkedMatchSessionId).toBeNull();
    ids.fixtureA = standalone.id;

    const linked = unwrap(
      await calendar.createFixture(db, U.capA, {
        ...fixtureInput(),
        matchSessionId: ids.sessionA,
      }),
    );
    expect(linked.linkedMatchSessionId).toBe(ids.sessionA);
  });

  it("rolls back fixture creation when the link is refused", async () => {
    const [{ count: before }] = await client<
      { count: number }[]
    >`SELECT count(*)::int FROM fixtures`;
    await expect(
      calendar.createFixture(db, U.capA, {
        ...fixtureInput(),
        matchSessionId: ids.sessionB,
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "MATCH_SESSION_NOT_FOUND" },
    });
    await expect(
      calendar.createFixture(db, U.capA, {
        ...fixtureInput(),
        matchSessionId: ids.sessionA,
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "MATCH_SESSION_ALREADY_LINKED" },
    });
    const [{ count: after }] = await client<
      { count: number }[]
    >`SELECT count(*)::int FROM fixtures`;
    expect(after).toBe(before);
  });

  it("returns the same response for out-of-scope and unknown fixtures", async () => {
    const outOfScope = await calendar.getFixture(db, U.memberB, {
      fixtureId: ids.fixtureA,
    });
    const unknown = await calendar.getFixture(db, U.memberB, {
      fixtureId: 2_000_000_000,
    });
    expect(outOfScope).toEqual(unknown);
    expect(outOfScope).toEqual({
      success: false,
      error: { code: "FIXTURE_NOT_FOUND" },
    });
  });

  it("reads fixtures with club membership and a team link (owner, roster or staff) only", async () => {
    for (const userId of [U.capA, U.athleteA, U.staffA, U.staffOnlyA]) {
      const fixture = unwrap(
        await calendar.getFixture(db, userId, { fixtureId: ids.fixtureA }),
      );
      expect(Object.keys(fixture).sort()).toEqual(
        [
          "canManage",
          "cancelledAt",
          "clubId",
          "competitionName",
          "id",
          "linkedMatchSessionId",
          "opponent",
          "season",
          "startsAt",
          "team",
          "version",
        ].sort(),
      );
      expect(fixture.startsAt).toBe("2026-12-06T15:00:00.000Z");
      expect(fixture.canManage).toBe(userId === U.capA);
    }

    // Staff off the roster lists the team's fixtures too.
    expect(
      unwrap(
        await calendar.listClubFixtures(db, U.staffOnlyA, {
          clubId: ids.clubA,
        }),
      ).length,
    ).toBeGreaterThan(0);

    // Same club, no access to the team.
    await expect(
      calendar.getFixture(db, U.memberNoTeam, { fixtureId: ids.fixtureA }),
    ).resolves.toEqual({
      success: false,
      error: { code: "FIXTURE_NOT_FOUND" },
    });
    expect(
      unwrap(
        await calendar.listClubFixtures(db, U.memberNoTeam, {
          clubId: ids.clubA,
        }),
      ),
    ).toEqual([]);

    // Team member whose club membership was removed.
    await client`DELETE FROM club_members WHERE club_id = ${ids.clubA} AND user_id = ${U.athleteNoClub}`;
    await expect(
      calendar.getFixture(db, U.athleteNoClub, { fixtureId: ids.fixtureA }),
    ).resolves.toEqual({
      success: false,
      error: { code: "FIXTURE_NOT_FOUND" },
    });
    await expect(
      calendar.listClubFixtures(db, U.athleteNoClub, { clubId: ids.clubA }),
    ).resolves.toEqual({ success: false, error: { code: "CLUB_NOT_FOUND" } });

    // Club B cannot list club A's calendar.
    await expect(
      calendar.listClubFixtures(db, U.memberB, { clubId: ids.clubA }),
    ).resolves.toEqual({ success: false, error: { code: "CLUB_NOT_FOUND" } });

    const list = unwrap(
      await calendar.listClubFixtures(db, U.athleteA, {
        clubId: ids.clubA,
        seasonId: ids.seasonA,
        from: "2026-12-01T00:00:00Z",
        to: "2026-12-31T23:59:59Z",
      }),
    );
    expect(list).toHaveLength(2);
    expect(list.every(fixture => fixture.team.id === ids.teamA)).toBe(true);
  });

  it("links match sessions only for the team owner, one per side", async () => {
    await expect(
      calendar.linkMatchSession(db, U.staffA, {
        fixtureId: ids.fixtureA,
        matchSessionId: ids.sessionA2,
      }),
    ).resolves.toEqual({ success: false, error: { code: "FORBIDDEN" } });
    await expect(
      calendar.linkMatchSession(db, U.staffOnlyA, {
        fixtureId: ids.fixtureA,
        matchSessionId: ids.sessionA2,
      }),
    ).resolves.toEqual({ success: false, error: { code: "FORBIDDEN" } });
    await expect(
      calendar.linkMatchSession(db, U.memberB, {
        fixtureId: ids.fixtureA,
        matchSessionId: ids.sessionA2,
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "FIXTURE_NOT_FOUND" },
    });
    await expect(
      calendar.linkMatchSession(db, U.capA, {
        fixtureId: ids.fixtureA,
        matchSessionId: ids.sessionB,
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "MATCH_SESSION_NOT_FOUND" },
    });

    const linked = unwrap(
      await calendar.linkMatchSession(db, U.capA, {
        fixtureId: ids.fixtureA,
        matchSessionId: ids.sessionA2,
      }),
    );
    expect(linked.linkedMatchSessionId).toBe(ids.sessionA2);
    await expect(
      calendar.linkMatchSession(db, U.capA, {
        fixtureId: ids.fixtureA,
        matchSessionId: ids.sessionA,
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "FIXTURE_ALREADY_LINKED" },
    });

    const unlinked = unwrap(
      await calendar.unlinkMatchSession(db, U.capA, {
        fixtureId: ids.fixtureA,
      }),
    );
    expect(unlinked.linkedMatchSessionId).toBeNull();
    unwrap(
      await calendar.linkMatchSession(db, U.capA, {
        fixtureId: ids.fixtureA,
        matchSessionId: ids.sessionA2,
      }),
    );
  });

  it("refuses to delete seasons and opponents in use", async () => {
    await expect(
      calendar.deleteSeason(db, U.capA, { seasonId: ids.seasonA }),
    ).resolves.toEqual({ success: false, error: { code: "SEASON_IN_USE" } });
    await expect(
      calendar.deleteOpponent(db, U.capA, { opponentId: ids.opponentA }),
    ).resolves.toEqual({ success: false, error: { code: "OPPONENT_IN_USE" } });
    const spare = unwrap(
      await calendar.createSeason(db, U.capA, {
        clubId: ids.clubA,
        name: "Pré-época",
      }),
    );
    // Admins see how many fixtures use each row; members do not.
    const [{ count: seasonUsage }] = await client<{ count: number }[]>`
      SELECT count(*)::int FROM fixtures WHERE season_id = ${ids.seasonA}
    `;
    expect(seasonUsage).toBeGreaterThan(0);
    const adminSeasons = unwrap(
      await calendar.listClubSeasons(db, U.capA, { clubId: ids.clubA }),
    );
    expect(adminSeasons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: ids.seasonA, fixtureCount: seasonUsage }),
        expect.objectContaining({ id: spare.id, fixtureCount: 0 }),
      ]),
    );
    const adminOpponents = unwrap(
      await calendar.listClubOpponents(db, U.adminA2, { clubId: ids.clubA }),
    );
    expect(
      adminOpponents.find(o => o.id === ids.opponentA)?.fixtureCount,
    ).toBeGreaterThan(0);
    const memberOpponents = unwrap(
      await calendar.listClubOpponents(db, U.athleteA, { clubId: ids.clubA }),
    );
    expect(memberOpponents.every(o => o.fixtureCount === null)).toBe(true);
    unwrap(await calendar.deleteSeason(db, U.capA, { seasonId: spare.id }));
  });

  it("keeps the fixture when its match session is deleted", async () => {
    await client`DELETE FROM match_sessions WHERE id = ${ids.sessionA2}`;
    const fixture = unwrap(
      await calendar.getFixture(db, U.capA, { fixtureId: ids.fixtureA }),
    );
    expect(fixture.linkedMatchSessionId).toBeNull();
  });

  it("keeps a team with fixtures bound to its club", async () => {
    await expect(
      db.execute(
        drizzleSql`UPDATE teams SET club_id = NULL WHERE id = ${ids.teamA}`,
      ),
    ).rejects.toMatchObject({
      cause: { code: "23503", constraint_name: "fixtures_team_club_fk" },
    });
  });

  const setStaffPermissions = (userId: string, permissions: string[]) =>
    client`UPDATE team_staff SET permissions = ${permissions} WHERE team_id = ${ids.teamA} AND user_id = ${userId}`;

  it("lets staff with fixtures.manage run the fixtures of that team only (ADR 0013)", async () => {
    await setStaffPermissions(U.staffA, ["events.manage", "fixtures.manage"]);

    const created = unwrap(
      await calendar.createFixture(db, U.staffA, {
        ...fixtureInput(),
        startsAt: "2027-01-10T15:00:00Z",
      }),
    );
    expect(created.canManage).toBe(true);
    const session = await insertSession(ids.teamA);
    unwrap(
      await calendar.linkMatchSession(db, U.staffA, {
        fixtureId: created.id,
        matchSessionId: session,
      }),
    );
    unwrap(
      await calendar.unlinkMatchSession(db, U.staffA, {
        fixtureId: created.id,
      }),
    );
    await expect(
      calendar.createFixture(db, U.staffA, {
        ...fixtureInput(),
        teamId: ids.teamA2,
      }),
    ).resolves.toEqual({ success: false, error: { code: "TEAM_NOT_FOUND" } });
    const [club] = unwrap(await calendar.listMyClubs(db, U.staffA));
    expect(club.ownedTeams).toEqual([]);
    expect(club.fixtureTeams).toEqual([{ id: ids.teamA, name: "it-team-a" }]);
    // Seasons and opponents stay with club admins.
    await expect(
      calendar.createOpponent(db, U.staffA, {
        clubId: ids.clubA,
        name: "Novo",
      }),
    ).resolves.toEqual({ success: false, error: { code: "FORBIDDEN" } });

    // Revocation stops writes at once.
    await setStaffPermissions(U.staffA, ["events.manage"]);
    await expect(
      calendar.createFixture(db, U.staffA, fixtureInput()),
    ).resolves.toEqual({ success: false, error: { code: "FORBIDDEN" } });
    await expect(
      calendar.linkMatchSession(db, U.staffA, {
        fixtureId: created.id,
        matchSessionId: session,
      }),
    ).resolves.toEqual({ success: false, error: { code: "FORBIDDEN" } });
  });

  it("requires club membership besides the permission", async () => {
    await setStaffPermissions(U.staffOnlyA, ["fixtures.manage"]);
    await client`DELETE FROM club_members WHERE club_id = ${ids.clubA} AND user_id = ${U.staffOnlyA}`;
    await expect(
      calendar.createFixture(db, U.staffOnlyA, fixtureInput()),
    ).resolves.toEqual({ success: false, error: { code: "FORBIDDEN" } });
  });

  it("adds the staff member to the club only when a club admin grants", async () => {
    const role = async (userId: string) =>
      (
        await client<{ role: string }[]>`
          SELECT role FROM club_members WHERE club_id = ${ids.clubA} AND user_id = ${userId}`
      )[0]?.role;
    const grant = (actorId: string, targetId: string, teamId = ids.teamA) =>
      db.transaction(tx =>
        calendar.grantFixtureClubMembership(tx, { actorId, targetId, teamId }),
      );

    const clubless = await insertTeam("it-team-clubless", U.capA);
    await expect(grant(U.capA, U.staffOnlyA, clubless)).resolves.toEqual({
      ok: false,
      code: "TEAM_NOT_IN_CLUB",
    });
    // A team owner who does not administer the club cannot add people.
    await expect(grant(U.capB, U.staffOnlyA)).resolves.toEqual({
      ok: false,
      code: "STAFF_NOT_CLUB_MEMBER",
    });
    expect(await role(U.staffOnlyA)).toBeUndefined();

    await expect(grant(U.capA, U.staffOnlyA)).resolves.toMatchObject({
      added: true,
    });
    expect(await role(U.staffOnlyA)).toBe("member");
    // Existing members keep their role.
    await expect(grant(U.capA, U.adminA2)).resolves.toMatchObject({
      added: false,
    });
    expect(await role(U.adminA2)).toBe("admin");
  });

  it("shows the club owner every team, without private data (ADR 0013)", async () => {
    const other = await insertTeam("it-team-other-owner", U.capB);
    await client`UPDATE teams SET club_id = ${ids.clubA}, logo_url = 'https://example.test/l.png' WHERE id = ${other}`;
    const list = async (userId: string) =>
      unwrap(
        await calendar.listVisibleClubTeams(db, userId, { clubId: ids.clubA }),
      );

    expect((await list(U.capA)).find(t => t.id === other)).toEqual({
      id: other,
      name: "it-team-other-owner",
      logoUrl: null,
      tags: [],
      access: false,
      archived: false,
    });
    for (const userId of [U.adminA2, U.memberNoTeam, U.staffA]) {
      expect((await list(userId)).some(t => t.id === other)).toBe(false);
    }
    await client`UPDATE teams SET archived_at = now() WHERE id = ${other}`;
    expect((await list(U.capA)).find(t => t.id === other)?.archived).toBe(true);
  });

  it("creates a callup from a fixture, linked, or nothing at all (ADR 0013)", async () => {
    const open = unwrap(
      await calendar.createFixture(db, U.capA, {
        ...fixtureInput(),
        startsAt: "2030-02-10T15:00:00Z",
      }),
    );
    const create = (userId: string, requestId: string) =>
      createMatchSessionsWithPayout(db, {
        userId,
        defaultTeamName: "X",
        checkCapacity: async () => true,
        input: {
          teamId: ids.teamA,
          fixtureId: open.id,
          requestId,
          type: "game",
          title: "Jogo vs Rivais",
          location: "Campo",
          startDate: new Date(open.startsAt),
        },
      });
    const sessions = async () =>
      (
        await client<{ count: number }[]>`
          SELECT count(*)::int FROM match_sessions WHERE team_id = ${ids.teamA}`
      )[0].count;

    // events.manage alone does not allow touching the fixture.
    await setStaffPermissions(U.staffA, ["events.manage"]);
    const before = await sessions();
    await expect(create(U.staffA, randomUUID())).resolves.toEqual({
      success: false,
      error: { code: "FORBIDDEN" },
    });
    expect(await sessions()).toBe(before);

    await setStaffPermissions(U.staffA, ["events.manage", "fixtures.manage"]);
    const requestId = randomUUID();
    const created = await create(U.staffA, requestId);
    if (!created.success) throw new Error(created.error.code);
    expect(
      unwrap(await calendar.getFixture(db, U.capA, { fixtureId: open.id }))
        .linkedMatchSessionId,
    ).toBe(created.data.event.id);

    // Retrying the same request returns it; a new one cannot add a second.
    await expect(create(U.staffA, requestId)).resolves.toMatchObject({
      success: true,
      data: { replayed: true },
    });
    await expect(create(U.capA, randomUUID())).resolves.toEqual({
      success: false,
      error: { code: "FIXTURE_ALREADY_LINKED" },
    });
    expect(await sessions()).toBe(before + 1);
  });
});
