import { randomUUID } from "node:crypto";
import path from "node:path";
import { sql as drizzleSql, eq } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import {
  createMatchSessionsWithPayout,
  type MatchSessionDb,
  updateMatchSessionWithPayout,
} from "../match-sessions";

/**
 * Integration tests for atomic MatchSession + Racha payout persistence
 * against a real PostgreSQL instance. Runs only when JOGABOLA_TEST_DATABASE_URL
 * points to a disposable local server.
 */
const adminUrl = process.env.JOGABOLA_TEST_DATABASE_URL;
const localHosts = new Set(["localhost", "127.0.0.1", "[::1]", "postgres"]);
const enabled = Boolean(adminUrl && localHosts.has(new URL(adminUrl).hostname));

const startDate = new Date("2026-12-01T20:00:00Z");

const U = {
  owner: "it-ms-owner",
  coach: "it-ms-coach",
  athlete: "it-ms-athlete",
  loner: "it-ms-loner",
} as const;

describe.skipIf(!enabled)("match-sessions + payout (PostgreSQL)", () => {
  const dbName = `jogabola_ms_${randomUUID().replaceAll("-", "")}`;
  let admin: ReturnType<typeof postgres>;
  let client: ReturnType<typeof postgres>;
  let db: MatchSessionDb;
  let ownerTeamId = 0;
  let rosterOnlyTeamId = 0;

  beforeAll(async () => {
    if (!adminUrl) throw new Error("JOGABOLA_TEST_DATABASE_URL is required");
    admin = postgres(adminUrl, { max: 1, onnotice: () => {} });
    await admin.unsafe(`CREATE DATABASE "${dbName}"`);

    const dbUrl = new URL(adminUrl);
    dbUrl.pathname = `/${dbName}`;
    client = postgres(dbUrl.toString(), { max: 4, onnotice: () => {} });
    db = drizzle(client, { schema });

    const migrationsFolder = path.resolve(
      process.cwd(),
      "src/db/migrations/current",
    );
    const migrations = readMigrationFiles({ migrationsFolder });
    await client.begin(async tx => {
      for (const migration of migrations) {
        for (const stmt of migration.sql) {
          if (stmt.trim()) await tx.unsafe(stmt);
        }
      }
    });

    for (const id of Object.values(U)) {
      await db.insert(schema.user).values({
        id,
        name: id,
        email: `${id}@example.com`,
        emailVerified: true,
        role: "user",
      });
    }

    const [rosterTeam] = await db
      .insert(schema.teams)
      .values({
        name: "Roster Only",
        slug: "it-roster-only",
        ownerId: U.athlete,
      })
      .returning({ id: schema.teams.id });
    rosterOnlyTeamId = rosterTeam.id;

    await db.insert(schema.teamMembers).values({
      teamId: rosterOnlyTeamId,
      playerId: U.owner,
      role: "player",
    });

    const [ownerTeam] = await db
      .insert(schema.teams)
      .values({
        name: "Owner Team",
        slug: "it-owner-team",
        ownerId: U.owner,
      })
      .returning({ id: schema.teams.id });
    ownerTeamId = ownerTeam.id;

    // Coach has events.manage but NOT payments.manage
    await db.insert(schema.teamStaff).values({
      teamId: ownerTeamId,
      userId: U.coach,
      title: "coach",
      permissions: ["events.manage", "attendance.manage"],
    });

    await db.insert(schema.teamPaymentSettings).values({
      teamId: ownerTeamId,
      stripeEnabled: false,
      stripeAccountId: "acct_keep_or_mask",
      mbwayEnabled: true,
      mbwayPhone: "912345678",
      mbwayName: "Dono",
      cashEnabled: true,
      cashInstructions: "No campo",
      transferEnabled: true,
      transferIban: "PT50000201231234567890154",
      transferName: "Dono",
    });
  });

  afterAll(async () => {
    await client?.end({ timeout: 5 });
    if (admin) {
      await admin.unsafe(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`,
        [dbName],
      );
      await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}"`);
      await admin.end({ timeout: 5 });
    }
  });

  it("skips roster-only teams and uses the first team with events.manage", async () => {
    const res = await createMatchSessionsWithPayout(db, {
      userId: U.owner,
      defaultTeamName: "Minha Equipa",
      input: {
        title: "Treino Fallback",
        type: "training",
        location: "Campo",
        startDate,
      },
      checkCapacity: async () => true,
    });

    expect(res.success).toBe(true);
    if (!res.success) return;
    expect(res.data.event.teamId).toBe(ownerTeamId);
  });

  it("auto-creates a team when the user has no team with events.manage", async () => {
    const res = await createMatchSessionsWithPayout(db, {
      userId: U.loner,
      defaultTeamName: "Equipa Auto",
      input: {
        title: "Primeiro Jogo",
        type: "game",
        location: "Campo",
        startDate,
      },
      checkCapacity: async () => true,
    });

    expect(res.success).toBe(true);
    if (!res.success) return;
    const [createdTeam] = await db
      .select()
      .from(schema.teams)
      .where(eq(schema.teams.id, res.data.event.teamId));
    expect(createdTeam.ownerId).toBe(U.loner);
    expect(createdTeam.name).toBe("Equipa Auto");
  });

  it("rolls back MatchSession creation when user lacks payments.manage and sends mbwayEnabled", async () => {
    const beforeCount = await db
      .select({ count: drizzleSql<number>`count(*)::int` })
      .from(schema.matchSessions)
      .where(eq(schema.matchSessions.teamId, ownerTeamId));

    const res = await createMatchSessionsWithPayout(db, {
      userId: U.coach,
      defaultTeamName: "Minha Equipa",
      input: {
        title: "Jogo Proibido",
        type: "game",
        location: "Campo",
        startDate,
        teamId: ownerTeamId,
        priceCents: 500,
        mbwayEnabled: true,
        mbwayPhone: "919999999",
      },
      checkCapacity: async () => true,
    });

    expect(res).toEqual({ success: false, error: { code: "FORBIDDEN" } });

    const afterCount = await db
      .select({ count: drizzleSql<number>`count(*)::int` })
      .from(schema.matchSessions)
      .where(eq(schema.matchSessions.teamId, ownerTeamId));
    expect(afterCount[0].count).toBe(beforeCount[0].count);
  });

  it("preserves bank transfer and stored details when updating MB WAY from event form", async () => {
    const created = await createMatchSessionsWithPayout(db, {
      userId: U.owner,
      defaultTeamName: "Minha Equipa",
      input: {
        title: "Jogo Pago",
        type: "game",
        location: "Campo",
        startDate,
        teamId: ownerTeamId,
        priceCents: 500,
        mbwayEnabled: true,
        mbwayPhone: "911111111",
      },
      checkCapacity: async () => true,
    });

    expect(created.success).toBe(true);
    if (!created.success) return;

    const updated = await updateMatchSessionWithPayout(db, {
      userId: U.owner,
      eventId: created.data.event.id,
      input: {
        priceCents: 600,
        mbwayEnabled: true,
      },
    });
    expect(updated.success).toBe(true);

    const settings = await db.query.teamPaymentSettings.findFirst({
      where: eq(schema.teamPaymentSettings.teamId, ownerTeamId),
    });
    expect(settings).toMatchObject({
      mbwayEnabled: true,
      mbwayPhone: "911111111",
      transferEnabled: true,
      transferIban: "PT50000201231234567890154",
      cashEnabled: true,
      stripeEnabled: false,
    });
  });

  it("refuses MB WAY write while payout_reconfigure_required_at is set without rolling back prior state", async () => {
    await db
      .update(schema.teamPaymentSettings)
      .set({ payoutReconfigureRequiredAt: new Date("2026-11-27T10:00:00Z") })
      .where(eq(schema.teamPaymentSettings.teamId, ownerTeamId));

    const res = await createMatchSessionsWithPayout(db, {
      userId: U.owner,
      defaultTeamName: "Minha Equipa",
      input: {
        title: "Jogo Bloqueado",
        type: "game",
        location: "Campo",
        startDate,
        teamId: ownerTeamId,
        priceCents: 500,
        mbwayEnabled: true,
        mbwayPhone: "912345678",
      },
      checkCapacity: async () => true,
    });

    expect(res).toEqual({
      success: false,
      error: { code: "PAYOUT_RECONFIGURE_REQUIRED" },
    });
  });
});
