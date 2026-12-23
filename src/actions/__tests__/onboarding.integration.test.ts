import { randomUUID } from "node:crypto";
import path from "node:path";
import { eq } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";
import type { SurveyData } from "@/lib/onboarding";
import { completeOnboarding, saveOnboardingRole } from "../onboarding.actions";

const state = vi.hoisted(() => ({
  db: null as unknown as PostgresJsDatabase<typeof schema>,
  actor: "" as string | null,
  eligible: true,
}));
vi.mock("@/db/client", () => ({
  get db() {
    return state.db;
  },
}));
vi.mock("@/lib/action-helpers", () => ({
  getAuthUser: async () =>
    state.actor
      ? {
          id: state.actor,
          name: state.actor,
          email: `${state.actor}@example.test`,
        }
      : null,
}));
vi.mock("@/lib/launch-gate", () => ({
  isPreLaunchEligible: async () => state.eligible,
}));

const adminUrl = process.env.JOGABOLA_TEST_DATABASE_URL;
const enabled =
  adminUrl &&
  ["localhost", "127.0.0.1", "[::1]", "postgres"].includes(
    new URL(adminUrl).hostname,
  );

describe.skipIf(!enabled)("onboarding decisions (PostgreSQL)", () => {
  const name = `jogabola_entry_${randomUUID().replaceAll("-", "")}`;
  let admin: ReturnType<typeof postgres>;
  let client: ReturnType<typeof postgres>;
  beforeAll(async () => {
    if (!adminUrl) throw new Error("Missing test database URL");
    admin = postgres(adminUrl, { max: 1, onnotice: () => {} });
    await admin.unsafe(`CREATE DATABASE "${name}"`);
    const url = new URL(adminUrl);
    url.pathname = `/${name}`;
    client = postgres(url.toString(), { max: 3, onnotice: () => {} });
    state.db = drizzle(client, { schema });
    const migrationsFolder = path.resolve("src/db/migrations/current");
    await client.begin(async tx => {
      for (const migration of readMigrationFiles({ migrationsFolder })) {
        for (const statement of migration.sql) {
          if (statement.trim()) await tx.unsafe(statement);
        }
      }
    });
  }, 30000);

  afterAll(async () => {
    await client?.end({ timeout: 5 });
    if (admin) {
      await admin.unsafe(`DROP DATABASE IF EXISTS "${name}"`);
      await admin.end({ timeout: 5 });
    }
  });

  async function start() {
    const id = randomUUID();
    state.actor = id;
    state.eligible = true;
    await state.db
      .insert(schema.user)
      .values({ id, name: id, email: `${id}@example.test` });
    return id;
  }
  async function read(id: string) {
    const [row] = await state.db
      .select({
        role: schema.user.role,
        done: schema.user.onboardingCompleted,
        fields: schema.profile.customFields,
        name: schema.profile.name,
      })
      .from(schema.user)
      .leftJoin(schema.profile, eq(schema.user.id, schema.profile.userId))
      .where(eq(schema.user.id, id));
    return row;
  }

  const answers: SurveyData = {
    role: "captain",
    intentions: ["organize_games", "stats"],
    context: "casual",
    managementIntent: "club",
    nationality: "pt",
  };

  it("rejects stale pages, anonymous users and ineligible accounts before writing", async () => {
    const id = await start();
    const other = await start();
    for (const actor of [other, null, id]) {
      state.actor = actor;
      state.eligible = actor !== id;
      expect(await saveOnboardingRole(id, "captain")).toEqual({
        success: false,
        reason: "sessionChanged",
      });
      expect(await completeOnboarding(id, "captain", answers)).toEqual({
        success: false,
        reason: "sessionChanged",
      });
    }
    for (const key of [id, other])
      expect(await read(key)).toMatchObject({
        role: null,
        done: false,
        fields: null,
      });
  });

  it("enforces the role and answer schema on the server", async () => {
    const id = await start();
    expect((await saveOnboardingRole(id, "admin" as "captain")).success).toBe(
      false,
    );
    await saveOnboardingRole(id, "athlete");
    expect((await completeOnboarding(id, "athlete", answers)).success).toBe(
      false,
    );
    expect(
      (
        await completeOnboarding(id, "athlete", {
          ...answers,
          role: "athlete",
          intentions: [],
        })
      ).success,
    ).toBe(false);
    expect(await read(id)).toMatchObject({
      role: "athlete",
      done: false,
      fields: null,
    });
  });

  it("allows a role change before completion and rejects an out-of-date tab", async () => {
    const id = await start();
    await saveOnboardingRole(id, "captain");
    await saveOnboardingRole(id, "athlete");
    expect(await completeOnboarding(id, "captain", answers)).toEqual({
      success: false,
      reason: "roleChanged",
    });
    expect(await read(id)).toMatchObject({
      role: "athlete",
      done: false,
      fields: null,
    });
    expect(
      await completeOnboarding(id, "athlete", {
        role: "athlete",
        intentions: ["stats"],
        context: "league",
      }),
    ).toEqual({ success: true });
    expect(await read(id)).toMatchObject({
      role: "athlete",
      done: true,
      fields: { survey_v1: { context: "league", intentions: ["stats"] } },
    });
    expect(await saveOnboardingRole(id, "captain")).toEqual({
      success: false,
      reason: "alreadyCompleted",
    });
  });

  it("preserves profile fields, records preferences once and grants no team or club access", async () => {
    const id = await start();
    await state.db.insert(schema.profile).values({
      userId: id,
      name: "Existing",
      role: "athlete",
      customFields: { other: "keep", nationality: "es" },
    });
    expect((await saveOnboardingRole(id, "captain")).success).toBe(true);
    const save = () => completeOnboarding(id, "captain", answers);
    expect((await save()).success).toBe(true);
    const initial = await read(id);
    expect(initial).toMatchObject({
      role: "captain",
      done: true,
      name: "Existing",
      fields: {
        other: "keep",
        nationality: "pt",
        survey_v1: { managementIntent: "club", context: "casual" },
      },
    });
    expect((await save()).success).toBe(true);
    for (const changed of [
      undefined,
      { ...answers, nationality: undefined },
      { ...answers, nationality: "es" },
      { ...answers, intentions: [] },
    ]) {
      expect(await completeOnboarding(id, "captain", changed)).toEqual({
        success: false,
        reason: "alreadySaved",
      });
    }
    expect(await read(id)).toEqual(initial);
    expect(await state.db.select().from(schema.teams)).toEqual([]);
    expect(await state.db.select().from(schema.clubs)).toEqual([]);
    expect(await state.db.select().from(schema.teamStaff)).toEqual([]);
    expect(await state.db.select().from(schema.clubMembers)).toEqual([]);
  });

  it("accepts repeated skips and never inserts a survey after a skip", async () => {
    const id = await start();
    await saveOnboardingRole(id, "captain");
    for (let i = 0; i < 2; i++)
      expect((await completeOnboarding(id, "captain")).success).toBe(true);
    expect(await completeOnboarding(id, "captain", answers)).toEqual({
      success: false,
      reason: "alreadySkipped",
    });
    expect(await read(id)).toMatchObject({ done: true, fields: null });
  });

  it("commits just one of two simultaneous decisions", async () => {
    const id = await start();
    await saveOnboardingRole(id, "captain");
    const [a, b] = await Promise.all([
      completeOnboarding(id, "captain", answers),
      completeOnboarding(id, "captain"),
    ]);
    expect(a.success).not.toBe(b.success);
    expect(a.success ? b : a).toMatchObject({
      reason: a.success ? "alreadySaved" : "alreadySkipped",
    });
    expect(Boolean((await read(id)).fields)).toBe(a.success);
  });
});
