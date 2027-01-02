import { randomUUID } from "node:crypto";
import path from "node:path";
import { and, sql as drizzleSql, eq } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";
import { hasEventCapacity } from "@/lib/plan-usage";
import {
  correctMatchReport,
  readMatchReport,
  recordMatchReport,
} from "../match-reports";
import {
  createMatchSessionsWithPayout,
  type MatchSessionDb,
  updateMatchSessionWithPayout,
} from "../match-sessions";
import { latestProofId, reviewGuard, reviewVersion } from "../payment-review";
import { weeklyTeamActivation } from "../weekly-team-activation";

// All capacity checks must use the transaction, never the application pool.
vi.mock("@/db/client", () => ({ db: null }));

/**
 * Integration tests for atomic MatchSession + Racha payout persistence
 * against a real PostgreSQL instance. Runs only when JOGABOLA_TEST_DATABASE_URL
 * points to a disposable local server.
 */
const adminUrl = process.env.JOGABOLA_TEST_DATABASE_URL;
const localHosts = new Set(["localhost", "127.0.0.1", "[::1]", "postgres"]);
const enabled = Boolean(adminUrl && localHosts.has(new URL(adminUrl).hostname));

const startDate = new Date(Date.now() + 2 * 24 * 3_600_000);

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

  it("serializes the last place in a month across teams belonging to the same owner", async () => {
    const [team] = await db
      .insert(schema.teams)
      .values({ ownerId: U.owner, slug: randomUUID(), name: "Quota" })
      .returning();
    const date = new Date("2040-04-15T16:00:00Z");
    await db.insert(schema.matchSessions).values(
      Array.from({ length: 9 }, (_, i) => ({
        teamId: ownerTeamId,
        title: `Quota ${i}`,
        location: "Pitch",
        startsAt: date,
      })),
    );
    const create = (teamId: number) =>
      createMatchSessionsWithPayout(db, {
        userId: U.owner,
        defaultTeamName: "X",
        input: {
          teamId,
          requestId: randomUUID(),
          type: "game",
          title: "Quota",
          startDate: date,
          location: "Pitch",
        },
        checkCapacity: hasEventCapacity,
      });
    const results = await Promise.all([create(team.id), create(ownerTeamId)]);
    expect(results.filter(result => result.success)).toHaveLength(1);
    expect(results).toContainEqual({
      success: false,
      error: { code: "EVENT_LIMIT_REACHED" },
    });
  });
  it("stores the same local kick-off time across a change to summer time", async () => {
    const result = await createMatchSessionsWithPayout(db, {
      userId: U.owner,
      defaultTeamName: "X",
      checkCapacity: hasEventCapacity,
      input: {
        teamId: ownerTeamId,
        type: "training",
        title: "Time zone",
        location: "Pitch",
        startDate: new Date("2027-03-22T18:00:00Z"),
        timeZone: "Europe/Lisbon",
        recurrenceFrequency: "weekly",
        recurrenceEndDate: new Date("2027-03-29T11:00:00Z"),
      },
    });
    expect(
      result.success && result.data.events.map(e => e.startsAt.toISOString()),
    ).toEqual(["2027-03-22T18:00:00.000Z", "2027-03-29T17:00:00.000Z"]);
  });
  it("replays a series once, preserves payout settings and checks authorization on retry", async () => {
    const before = await db.query.teamPaymentSettings.findFirst({
      where: eq(schema.teamPaymentSettings.teamId, ownerTeamId),
    });
    const input: import("../match-sessions").CreateMatchSessionInput = {
      requestId: randomUUID(),
      teamId: ownerTeamId,
      title: "Ball control",
      type: "training",
      location: "Pitch",
      priceCents: 700,
      startDate: new Date("2041-03-01T10:00:00Z"),
      recurrenceFrequency: "weekly",
      recurrenceEndDate: new Date("2041-03-18T10:00:00Z"),
    };
    const send = () =>
      createMatchSessionsWithPayout(db, {
        userId: U.coach,
        defaultTeamName: "X",
        input,
        checkCapacity: hasEventCapacity,
      });
    const results = await Promise.all([send(), send()]);
    expect(results.every(r => r.success)).toBe(true);
    expect(new Set(results.map(r => r.success && r.data.event.id)).size).toBe(
      1,
    );
    expect(
      await db
        .select()
        .from(schema.matchSessions)
        .where(eq(schema.matchSessions.title, input.title)),
    ).toHaveLength(3);
    expect(
      await db.query.teamPaymentSettings.findFirst({
        where: eq(schema.teamPaymentSettings.teamId, ownerTeamId),
      }),
    ).toEqual(before);
    await client`UPDATE team_staff SET permissions='{}' WHERE team_id=${ownerTeamId} AND user_id=${U.coach}`;
    try {
      expect(await send()).toEqual({
        success: false,
        error: { code: "FORBIDDEN" },
      });
    } finally {
      await client`UPDATE team_staff SET permissions=ARRAY['events.manage','attendance.manage'] WHERE team_id=${ownerTeamId} AND user_id=${U.coach}`;
    }
  });
  it("resolves invites by membership, including an unverified account and a guest", async () => {
    const guestId = randomUUID(),
      athleteId = randomUUID();
    await db.insert(schema.user).values({
      id: athleteId,
      name: "Member",
      email: "member@example.test",
      emailVerified: false,
      role: "user",
    });
    await db
      .insert(schema.teamMembers)
      .values({ teamId: ownerTeamId, playerId: athleteId });
    await db.insert(schema.players).values({
      id: guestId,
      teamId: ownerTeamId,
      email: "pending@example.test",
      displayName: "Guest",
    });
    const invite = (ids: string[]) =>
      createMatchSessionsWithPayout(db, {
        userId: U.coach,
        defaultTeamName: "Team",
        input: {
          teamId: ownerTeamId,
          title: "Invites",
          type: "training",
          location: "Campo",
          startDate,
          invitedPlayers: ids.map(id => ({ id })),
        },
        checkCapacity: async () => true,
      });
    const result = await invite([guestId, athleteId, athleteId]);
    expect(result.success).toBe(true);
    if (!result.success) return;
    const rows = await db
      .select({
        playerId: schema.attendance.playerId,
        guestEmail: schema.attendance.guestEmail,
      })
      .from(schema.attendance)
      .where(eq(schema.attendance.matchSessionId, result.data.event.id));
    expect(rows).toHaveLength(2);
    expect(rows).toEqual(
      expect.arrayContaining([
        { playerId: athleteId, guestEmail: null },
        { playerId: null, guestEmail: "pending@example.test" },
      ]),
    );
    const queued = await db
      .select({
        kind: schema.eventCallupDeliveries.kind,
        sender: schema.eventCallupDeliveries.requestedBy,
      })
      .from(schema.eventCallupDeliveries)
      .innerJoin(
        schema.attendance,
        eq(schema.attendance.id, schema.eventCallupDeliveries.attendanceId),
      )
      .where(eq(schema.attendance.matchSessionId, result.data.event.id));
    expect(queued).toEqual([
      { kind: "invitation", sender: U.coach },
      { kind: "invitation", sender: U.coach },
    ]);
    expect(
      await db.query.notifications.findMany({
        where: and(
          eq(schema.notifications.userId, athleteId),
          eq(schema.notifications.type, "callup_invitation"),
        ),
      }),
    ).toHaveLength(1);
    const other = await invite([U.owner, athleteId]);
    expect(other).toEqual({
      success: false,
      error: { code: "ROSTER_CHANGED" },
    });
    expect(
      await db
        .select()
        .from(schema.matchSessions)
        .where(eq(schema.matchSessions.title, "Invites")),
    ).toHaveLength(1);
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
      checkCapacity: hasEventCapacity,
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
  it("reviews the latest proof once and rejects competing decisions", async () => {
    const [event] = await db
      .insert(schema.matchSessions)
      .values({
        teamId: ownerTeamId,
        title: "Review",
        location: "Test",
        startsAt: startDate,
      })
      .returning();
    const [reservation] = await db
      .insert(schema.matchReservations)
      .values({ matchSessionId: event.id, playerId: U.athlete })
      .returning();
    const [payment] = await db
      .insert(schema.payments)
      .values({
        matchReservationId: reservation.id,
        amountCents: 500,
        status: "review_required",
        method: "transfer",
      })
      .returning();
    const read = () =>
      db
        .select({ version: reviewVersion, file: schema.paymentProofs.fileUrl })
        .from(schema.payments)
        .leftJoin(
          schema.paymentProofs,
          eq(schema.paymentProofs.id, latestProofId),
        )
        .where(eq(schema.payments.id, payment.id));
    const write = (userId: string, version: string, status: string) =>
      db
        .update(schema.payments)
        .set({ status })
        .where(
          reviewGuard(
            payment.id,
            ownerTeamId,
            userId,
            version,
            status === "approved",
          ),
        )
        .returning();
    const [initial] = await read();
    await db.insert(schema.paymentProofs).values(
      ["a", "b"].map(fileUrl => ({
        paymentId: payment.id,
        fileUrl,
        createdAt: startDate,
      })),
    );
    const rows = await read();
    expect(rows).toHaveLength(1);
    expect(rows[0].file).toBe("b");
    expect(await write(U.owner, initial.version, "approved")).toHaveLength(0);
    expect(await write(U.coach, rows[0].version, "approved")).toHaveLength(0);
    const results = await Promise.all(
      ["approved", "rejected"].map(status =>
        write(U.owner, rows[0].version, status),
      ),
    );
    expect(results.flat()).toHaveLength(1);
    await db
      .update(schema.payments)
      .set({ status: "refunded" })
      .where(eq(schema.payments.id, payment.id));
    expect(
      await write(U.owner, (await read())[0].version, "approved"),
    ).toHaveLength(0);
  });

  it("promotes the earliest eligible waiting player when capacity grows, preserving the original fee", async () => {
    const [event] = await db
      .insert(schema.matchSessions)
      .values({
        teamId: ownerTeamId,
        title: "Treino com espera",
        location: "Campo",
        startsAt: startDate,
        createdBy: U.owner,
        capacity: 1,
        priceCents: 500,
      })
      .returning();
    await db.insert(schema.attendance).values([
      { matchSessionId: event.id, playerId: U.owner, status: "confirmed" },
      {
        matchSessionId: event.id,
        playerId: U.athlete,
        status: "reserve",
        waitlistedAt: new Date("2026-07-14T12:00:00Z"),
      },
      {
        matchSessionId: event.id,
        playerId: U.loner,
        status: "reserve",
        waitlistedAt: new Date("2026-07-14T11:00:00Z"),
      },
    ]);
    const update = (
      input: Parameters<typeof updateMatchSessionWithPayout>[1]["input"],
    ) =>
      updateMatchSessionWithPayout(db, {
        eventId: event.id,
        userId: U.owner,
        input,
      });
    const result = await update({
      title: "Treino confirmado",
      location: "Campo 2",
      maxParticipants: "2",
    });
    expect(result).toMatchObject({
      success: true,
      data: { title: "Treino confirmado", location: "Campo 2", capacity: 2 },
    });
    const rows = await db.query.attendance.findMany({
      where: eq(schema.attendance.matchSessionId, event.id),
    });
    expect(
      rows
        .filter(row => row.status === "confirmed")
        .map(row => row.playerId)
        .sort(),
    ).toEqual([U.loner, U.owner].sort());
    const reservation = await db.query.matchReservations.findFirst({
      where: and(
        eq(schema.matchReservations.matchSessionId, event.id),
        eq(schema.matchReservations.playerId, U.loner),
      ),
    });
    expect(reservation).toBeDefined();
    if (!reservation) return;
    expect(
      await db.query.payments.findFirst({
        where: eq(schema.payments.matchReservationId, reservation.id),
      }),
    ).toMatchObject({
      status: "pending",
      amountCents: 500,
      method: "unselected",
    });
    expect(
      await db.query.notifications.findMany({
        where: and(
          eq(schema.notifications.userId, U.loner),
          eq(schema.notifications.type, "attendance_reserve_promoted"),
        ),
      }),
    ).toHaveLength(1);
    await expect(update({ maxParticipants: "1" })).resolves.toEqual({
      success: false,
      error: { code: "CAPACITY_BELOW_CONFIRMED" },
    });
    await expect(update({ priceCents: 700 })).resolves.toEqual({
      success: false,
      error: { code: "EVENT_PRICE_LOCKED" },
    });
  });

  it("counts independent teams by Lisbon week and ignores staff-recorded confirmations", async () => {
    const createdAt = new Date("2026-07-12T23:10:00Z");
    const [personal, managed, noOrganizer] = await db
      .insert(schema.matchSessions)
      .values([
        {
          teamId: ownerTeamId,
          title: "Other player",
          location: "Campo",
          startsAt: startDate,
          createdAt,
          createdBy: U.owner,
        },
        {
          teamId: rosterOnlyTeamId,
          title: "Manager recorded",
          location: "Campo",
          startsAt: startDate,
          createdAt,
          createdBy: U.athlete,
        },
        {
          teamId: ownerTeamId,
          title: "Legacy date",
          location: "Campo",
          startsAt: startDate,
          createdAt,
        },
      ])
      .returning();
    const recordedAt = new Date("2026-07-14T12:00:00Z");
    await db.insert(schema.attendanceResponses).values([
      {
        matchSessionId: personal.id,
        actorId: U.coach,
        playerId: U.coach,
        status: "confirmed",
        source: "self",
        recordedAt,
      },
      {
        matchSessionId: personal.id,
        actorId: U.athlete,
        playerId: U.athlete,
        status: "confirmed",
        source: "self",
        recordedAt,
      },
      {
        matchSessionId: managed.id,
        actorId: U.athlete,
        playerId: U.owner,
        status: "confirmed",
        source: "staff",
        recordedAt,
      },
      {
        matchSessionId: noOrganizer.id,
        actorId: U.athlete,
        playerId: U.athlete,
        status: "confirmed",
        source: "self",
        recordedAt,
      },
    ]);
    await expect(weeklyTeamActivation(db, "2026-07-13")).resolves.toEqual({
      weekStart: "2026-07-13",
      activeTeams: 1,
      events: 3,
      eventsWithKnownOrganizer: 2,
    });
    await expect(
      weeklyTeamActivation(db, "2026-07-13", [ownerTeamId]),
    ).resolves.toMatchObject({ activeTeams: 0 });
  });

  it("closes a past match once and keeps real attendance distinct from a reply", async () => {
    const [event] = await db
      .insert(schema.matchSessions)
      .values({
        teamId: ownerTeamId,
        title: "Amigável",
        location: "Campo",
        eventType: "game",
        startsAt: new Date(Date.now() - 3 * 3_600_000),
      })
      .returning();
    const [participant] = await db
      .insert(schema.attendance)
      .values({
        matchSessionId: event.id,
        playerId: U.athlete,
        status: "pending",
      })
      .returning();
    const input = {
      actorId: U.owner,
      eventId: event.id,
      score: { goalsFor: 2, goalsAgainst: 1 },
      participants: [
        {
          key: `attendance:${participant.id}`,
          status: "present" as const,
          goals: 1,
        },
      ],
    };
    await expect(
      recordMatchReport(db, { ...input, actorId: U.loner }),
    ).resolves.toEqual({
      success: false,
      error: { code: "FORBIDDEN" },
    });
    // Nothing can be closed before it is over: neither a future kick-off nor
    // a match that is still being played.
    const played = { startsAt: event.startsAt, endsAt: event.endsAt };
    for (const schedule of [
      { startsAt: new Date(Date.now() + 3_600_000), endsAt: null },
      {
        startsAt: new Date(Date.now() - 3_600_000),
        endsAt: new Date(Date.now() + 3_600_000),
      },
    ]) {
      await db
        .update(schema.matchSessions)
        .set(schedule)
        .where(eq(schema.matchSessions.id, event.id));
      await expect(recordMatchReport(db, input)).resolves.toEqual({
        success: false,
        error: { code: "REPORT_UNAVAILABLE" },
      });
      expect(await readMatchReport(db, event.id)).toBeFalsy();
    }
    await db
      .update(schema.matchSessions)
      .set(played)
      .where(eq(schema.matchSessions.id, event.id));
    const concurrent = await Promise.all([
      recordMatchReport(db, input),
      recordMatchReport(db, input),
    ]);
    expect(concurrent.filter(row => row.success)).toHaveLength(1);
    expect(concurrent.filter(row => !row.success)).toEqual([
      { success: false, error: { code: "REPORT_ALREADY_CLOSED" } },
    ]);
    const report = await readMatchReport(db, event.id);
    expect(report).toMatchObject({
      goalsFor: 2,
      goalsAgainst: 1,
      closedByName: U.owner,
      participants: expect.arrayContaining([
        expect.objectContaining({
          name: U.athlete,
          status: "present",
          goals: 1,
        }),
      ]),
    });
    expect(
      await db.query.attendance.findFirst({
        where: eq(schema.attendance.id, participant.id),
      }),
    ).toMatchObject({ status: "pending" });
    expect(
      await db.query.matchSessions.findFirst({
        where: eq(schema.matchSessions.id, event.id),
      }),
    ).toMatchObject({ status: "completed" });

    if (!report) throw new Error("Missing report");
    const correction = {
      actorId: U.owner,
      eventId: event.id,
      version: report.closedAt,
      score: { goalsFor: 0, goalsAgainst: 0 },
      participants: report.participants.map(({ id }) => ({
        key: `participant:${id}`,
        status: "absent" as const,
        goals: 0,
      })),
    };
    await expect(
      correctMatchReport(db, { ...correction, actorId: U.loner }),
    ).resolves.toEqual({ success: false, error: { code: "FORBIDDEN" } });
    await expect(
      correctMatchReport(db, {
        ...correction,
        participants: correction.participants.map(row => ({
          ...row,
          goals: 1,
        })),
      }),
    ).resolves.toEqual({ success: false, error: { code: "INVALID_SCORERS" } });
    const attempts = await Promise.all([
      correctMatchReport(db, correction),
      correctMatchReport(db, correction),
    ]);
    expect(attempts.filter(row => row.success)).toHaveLength(1);
    expect(attempts.filter(row => !row.success)).toEqual([
      { success: false, error: { code: "REPORT_CHANGED" } },
    ]);
    expect(await readMatchReport(db, event.id)).toMatchObject({
      goalsFor: 0,
      goalsAgainst: 0,
      participants: report.participants.map(({ id }) => ({
        id,
        status: "absent",
        goals: 0,
      })),
    });
  });
});
