import { randomUUID } from "node:crypto";
import path from "node:path";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";
import { trackServerEvent } from "@/lib/analytics-server";
import { type JourneyFact, rehearseCohort } from "@/lib/club-team-cohort";
import { confirmUserAttendance } from "../attendance.actions";
import { createClubWithTeam } from "../clubs.actions";
import { createEvent } from "../match-sessions.actions";
import { completeOnboarding, saveOnboardingRole } from "../onboarding.actions";
import { setMyAthleteStatus } from "../team-staff.actions";
import { createTeam } from "../teams.actions";

const state = vi.hoisted(() => ({
  db: null as unknown as PostgresJsDatabase<typeof schema>,
  actor: "owner",
}));
vi.mock("@/db/client", () => ({
  get db() {
    return state.db;
  },
}));
vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: async () => ({
        user: {
          id: state.actor,
          name: state.actor,
          email: `${state.actor}@example.test`,
        },
        session: {},
      }),
    },
  },
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => () => "First team",
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/email", () => ({
  sendTeamTransferEmail: async () => ({ success: true }),
  sendEmail: vi.fn(),
}));
vi.mock("@/lib/launch-gate", () => ({ isPreLaunchEligible: async () => true }));
vi.mock("@/lib/analytics-server", () => ({ trackServerEvent: vi.fn() }));

const adminUrl = process.env.JOGABOLA_TEST_DATABASE_URL;
const enabled =
  adminUrl &&
  ["localhost", "127.0.0.1", "[::1]", "postgres"].includes(
    new URL(adminUrl).hostname,
  );

describe.skipIf(!enabled)("management start (PostgreSQL)", () => {
  const name = `jogabola_start_${randomUUID().replaceAll("-", "")}`;
  let admin: ReturnType<typeof postgres>;
  let client: ReturnType<typeof postgres>;
  beforeAll(async () => {
    if (!adminUrl) throw new Error("Missing test database URL");
    admin = postgres(adminUrl, { max: 1, onnotice: () => {} });
    await admin.unsafe(`CREATE DATABASE "${name}"`);
    const url = new URL(adminUrl);
    url.pathname = `/${name}`;
    client = postgres(url.toString(), { max: 5, onnotice: () => {} });
    state.db = drizzle(client, { schema });
    const migrationsFolder = path.resolve("src/db/migrations/current");
    await client.begin(async tx => {
      for (const migration of readMigrationFiles({ migrationsFolder })) {
        for (const statement of migration.sql) {
          if (statement.trim()) await tx.unsafe(statement);
        }
      }
    });
    await state.db.insert(schema.user).values(
      ["owner", "captain"].map(id => ({
        id,
        name: id,
        email: `${id}@example.test`,
        emailVerified: true,
        role: "captain",
      })),
    );
  }, 30000);

  afterAll(async () => {
    await client?.end({ timeout: 5 });
    if (admin) {
      await admin.unsafe(`DROP DATABASE IF EXISTS "${name}"`);
      await admin.end({ timeout: 5 });
    }
  });

  // Observe the lock queue before releasing the competing transaction.
  async function waitForBlocked(tx: postgres.TransactionSql, count: number) {
    await vi.waitFor(
      async () => {
        await tx`select pg_stat_clear_snapshot()`;
        const rows =
          await tx`select 1 from pg_stat_activity where datname=current_database() and cardinality(pg_blocking_pids(pid))>0`;
        expect(rows).toHaveLength(count);
      },
      { timeout: 3000, interval: 20 },
    );
  }

  it("allocates the last team slot once across two simultaneous creations", async () => {
    state.actor = "captain";
    await state.db.insert(schema.teams).values(
      ["first", "second"].map(slug => ({
        slug,
        name: slug,
        ownerId: state.actor,
      })),
    );
    const writes: ReturnType<typeof createTeam>[] = [];
    await client.begin(async tx => {
      await tx`select id from "user" where id='captain' for update`;
      for (const slug of ["third", "fourth"])
        writes.push(
          createTeam({ name: slug, slug, expectedAccountId: "captain" }),
        );
      await waitForBlocked(tx, 2);
    });
    const results = await Promise.all(writes);
    expect(results.filter(result => result.success)).toHaveLength(1);
    expect(results).toContainEqual({
      success: false,
      error: { code: "PLAN_LIMIT_REACHED" },
    });
    expect(
      await client`select id from teams where owner_id='captain'`,
    ).toHaveLength(3);
  });

  it.each([
    "team",
    "club",
  ] as const)("rehearses the %s funnel from committed decisions on a disposable database", async intent => {
    const account = `organiser-${intent}`;
    const visitor = `other-${intent}`;
    await state.db.insert(schema.user).values(
      [account, visitor].map(id => ({
        id,
        name: id,
        email: `${id}@example.test`,
        emailVerified: true,
      })),
    );
    state.actor = account;
    const tracker = vi.mocked(trackServerEvent);
    tracker.mockClear();
    const start = Date.now();
    const facts: JourneyFact[] = [];
    const tick = () => ({
      at: Date.now(),
      order: facts.length,
      consented: true,
    });
    const results = () =>
      rehearseCohort(facts, start, start + 86400000)[intent];
    expect(await saveOnboardingRole(account, "captain")).toEqual({
      success: true,
    });
    const answers = {
      role: "captain" as const,
      managementIntent: intent,
      intentions: [],
      context: "",
    };
    expect(await completeOnboarding(account, "captain", answers)).toEqual({
      success: true,
    });
    const [saved] =
      await client`select custom_fields->'survey_v1'->>'managementIntent' as intent from profile where user_id=${account}`;
    expect(saved.intent).toBe(intent);
    facts.push({
      ...tick(),
      actor: 1,
      name: "onboarding_completed",
      role: "captain",
      intent,
    });

    const created = await createTeam({
      name: account,
      slug: account,
      expectedAccountId: account,
    });
    if (!created.success) throw new Error(created.error.code);
    const teamId = created.data.id;
    expect(tracker).toHaveBeenCalledWith(
      account,
      "team_created",
      expect.anything(),
    );
    facts.push({ ...tick(), actor: 1, name: "team_created", team: 1 });
    if (intent === "club") {
      const result = await createClubWithTeam({
        name: "Clube de teste",
        teamId,
        expectedAccountId: account,
      });
      if (!result.success) throw new Error(result.error.code);
      expect(result.data.teamId).toBe(teamId);
      facts.push({ ...tick(), actor: 1, name: "club_created", team: 1 });
    }
    const input = {
      teamId,
      requestId: randomUUID(),
      title: "Morning session",
      type: "training" as const,
      location: "Pitch",
      startDate: new Date(start + 86400000),
      maxParticipants: intent === "team" ? "2" : "1",
    };
    const game = await createEvent(input);
    if (!game.success) throw new Error(game.error.code);
    expect(await createEvent(input)).toMatchObject({
      success: true,
      data: { id: game.data.id },
    });
    expect(
      tracker.mock.calls.filter(call => call[1] === "event_created"),
    ).toHaveLength(1);
    expect(
      await client`select user_id from match_creation_requests where event_id=${game.data.id}`,
    ).toEqual([{ user_id: account }]);
    expect(game.data.teamId).toBe(teamId);
    facts.push({
      ...tick(),
      actor: 1,
      name: "event_created",
      team: 1,
      callup: 1,
    });

    const [{ share_token: shareToken }] =
      await client`select share_token from match_sessions where id=${game.data.id}`;
    // The existing tracking name alone also covers reserve places.
    const respond = async () => {
      const result = await confirmUserAttendance(game.data.id, {
        shareToken,
      });
      if (!result.success) throw new Error(result.error);
      facts.push({
        ...tick(),
        name: "attendance_confirmed",
        actor: state.actor === account ? 1 : 2,
        callup: 1,
        status: result.status,
      });
      return result.status;
    };
    expect(await respond()).toBe("confirmed");
    expect(results().firstOther).toBe(0);
    state.actor = visitor;
    expect(await respond()).toBe(intent === "team" ? "confirmed" : "reserve");
    expect(results()).toEqual({
      clicks: 0,
      organisers: 1,
      firstTeams: 1,
      newClubs: intent === "club" ? 1 : 0,
      existingClubs: 0,
      firstCallups: 1,
      firstOther: intent === "team" ? 1 : 0,
    });
  });

  it("rechecks the archive before opting the owner into the roster", async () => {
    state.actor = "owner";
    const [team] = await state.db
      .insert(schema.teams)
      .values({ slug: "archiving", name: "Archiving", ownerId: "owner" })
      .returning();
    let pending: ReturnType<typeof setMyAthleteStatus> | undefined;
    await client.begin(async tx => {
      await tx`select id from teams where id=${team.id} for update`;
      await tx`update teams set archived_at=now() where id=${team.id}`;
      pending = setMyAthleteStatus({
        expectedAccountId: "owner",
        teamId: team.id,
        isAthlete: true,
      });
      await waitForBlocked(tx, 1);
    });
    expect(await pending).toEqual({
      success: false,
      error: { code: "TEAM_ARCHIVED" },
    });
    expect(
      await client`select id from team_members where team_id=${team.id}`,
    ).toHaveLength(0);
  });
});
