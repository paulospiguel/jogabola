import { randomUUID } from "node:crypto";
import path from "node:path";
import { eq } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { GET as getToken } from "@/app/api/ably/token/route";
import { withdrawPendingCallups } from "@/db/queries/event-invitations";
import * as schema from "@/db/schema";
import {
  cancelUserAttendance,
  confirmUserAttendance,
  getEventAttendanceWithUsers,
  getEventRoster,
  getPublicEventAvailability,
  managerBlockParticipant,
  managerRemoveParticipant,
  managerUpdateParticipantStatus,
  upsertAttendance,
} from "../attendance.actions";
import {
  censorMessage,
  deleteMyMessage,
  getEventMessages,
  sendEventMessage,
} from "../event-chat.actions";
import { waiveTeamFine } from "../fines.actions";
import { verifyGuestOTP } from "../guest-rsvp.actions";
import { createEvent, getEvents } from "../match-sessions.actions";
import { createPayment } from "../payments/payment-lifecycle.actions";

const state = vi.hoisted(() => ({
  db: null as unknown as PostgresJsDatabase<typeof schema>,
  actor: "owner",
  cookies: new Map<string, { value: string }>(),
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
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) => state.cookies.get(name),
    set: (name: string, value: string) => state.cookies.set(name, { value }),
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

vi.mock("@/lib/email", () => ({
  sendAttendanceConfirmed: vi.fn().mockResolvedValue({ success: true }),
}));
vi.mock("@/lib/analytics-server", () => ({
  trackServerEvent: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/lib/s3", () => ({
  getPresignedUploadUrl: vi.fn(),
  getR2PublicUrl: vi.fn(),
}));
const provider = vi.hoisted(() => ({ publish: vi.fn(), token: vi.fn() }));
vi.mock("@/lib/ably", () => ({
  getAblyRest: () => ({
    channels: { get: () => ({ publish: provider.publish }) },
    auth: { createTokenRequest: provider.token },
  }),
  eventChannelName: (id: number) => `event-chat:${id}`,
  isChatRealtimeConfigured: () => true,
  EVENT_CHAT_MESSAGE_EVENT: "changed",
}));
const adminUrl = process.env.JOGABOLA_TEST_DATABASE_URL;
const enabled =
  adminUrl &&
  ["localhost", "127.0.0.1", "[::1]", "postgres"].includes(
    new URL(adminUrl).hostname,
  );

describe.skipIf(!enabled)("event detail and chat (PostgreSQL)", () => {
  const name = `jogabola_events_${randomUUID().replaceAll("-", "")}`;
  let admin: ReturnType<typeof postgres>;
  let client: ReturnType<typeof postgres>;
  beforeAll(async () => {
    if (!adminUrl) throw new Error("Missing test database URL");
    admin = postgres(adminUrl, { max: 1, onnotice: () => {} });
    await admin.unsafe(`CREATE DATABASE "${name}"`);
    const url = new URL(adminUrl);
    url.pathname = `/${name}`;
    client = postgres(url.toString(), { max: 1, onnotice: () => {} });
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
      ["owner", "staff", "recipient", "player", "private", "captain"].map(
        id => ({
          id,
          name: id,
          email: `${id}@example.test`,
          emailVerified: true,
          role: "athlete",
        }),
      ),
    );
  }, 30000);

  afterAll(async () => {
    await client?.end({ timeout: 5 });
    if (admin) {
      await admin.unsafe(`DROP DATABASE IF EXISTS "${name}"`);
      await admin.end({ timeout: 5 });
    }
  });

  async function fixture(ended = false) {
    const [team] = await state.db
      .insert(schema.teams)
      .values({ slug: randomUUID(), name: "Test", ownerId: "owner" })
      .returning();
    await state.db.insert(schema.teamStaff).values([
      {
        teamId: team.id,
        userId: "staff",
        permissions: ["events.manage"],
        title: "coach",
        createdBy: "owner",
      },
      {
        teamId: team.id,
        userId: "private",
        permissions: [],
        title: "secretary",
        createdBy: "owner",
      },
    ]);
    const [event] = await state.db
      .insert(schema.matchSessions)
      .values({
        teamId: team.id,
        title: "Test",
        location: "Test",
        capacity: 1,
        priceCents: 500,
        paymentRequired: true,
        startsAt: new Date(Date.now() + (ended ? -1 : 2) * 86400000),
      })
      .returning();
    await state.db.insert(schema.attendance).values([
      { matchSessionId: event.id, playerId: "player", status: "confirmed" },
      { matchSessionId: event.id, playerId: "recipient", status: "pending" },
    ]);
    return event;
  }
  it("creates the first call-up on a single connection, then replays it without duplicate invites", async () => {
    state.actor = "captain";
    const startDate = new Date(Date.now() + 14 * 86400000);
    const input = {
      requestId: randomUUID(),
      title: "Morning session",
      type: "training" as const,
      location: "Pitch",
      startDate,
    };
    const first = await createEvent(input);
    if (!first.success) throw new Error(first.error.code);
    expect(first.data.type).toBe("training");
    const again = await createEvent(input);
    expect(again).toMatchObject({
      success: true,
      data: { id: first.data.id, teamId: first.data.teamId },
    });
    expect(await createEvent({ ...input, title: "Changed" })).toMatchObject({
      success: false,
      error: { code: "REQUEST_CHANGED" },
    });
    const rows =
      await client`SELECT id FROM match_sessions WHERE team_id=${first.data.teamId}`;
    expect(rows).toHaveLength(1);
    await client`UPDATE teams SET archived_at=now() WHERE id=${first.data.teamId}`;
    expect(
      await createEvent({ ...input, teamId: first.data.teamId }),
    ).toMatchObject({ success: false, error: { code: "TEAM_ARCHIVED" } });
  });

  it("selects the next live call-up before the limit and preserves its declared type", async () => {
    const event = await fixture();
    state.actor = "owner";
    await client`UPDATE match_sessions SET event_type='training', title='Match day' WHERE id=${event.id}`;
    await client`INSERT INTO match_sessions (team_id,title,location,starts_at,status)
      SELECT ${event.teamId},'X','Pitch',now()+n*interval '1 hour',case when n%2=0 then 'canceled' else 'cancelled' end from generate_series(1,11)n`;
    const next = await getEvents({ teamId: event.teamId, limit: 1 });
    expect(next).toMatchObject({
      success: true,
      data: [{ id: event.id, type: "training" }],
    });
    expect(
      await getEvents({ teamId: event.teamId, agenda: true }),
    ).toMatchObject({
      success: true,
      data: [{ id: event.id, type: "training" }],
    });
  });

  async function roster(eventId: number) {
    const result = await getEventAttendanceWithUsers(eventId);
    if (!result.success) throw new Error(result.error);
    return result.data;
  }

  it.each([
    "guest",
    "account",
  ])("matches only the verified %s invitation in this event", async mode => {
    const event = await fixture();
    const other = await fixture();
    const email = "captain@example.test";
    const pending = {
      guestName: "Rui",
      guestEmail: " Captain@EXAMPLE.TEST ",
      status: "pending",
    };
    const [invitation] = await state.db
      .insert(schema.attendance)
      .values([
        { ...pending, matchSessionId: event.id },
        {
          ...pending,
          matchSessionId: event.id,
          guestEmail: "other@example.test",
        },
        { ...pending, matchSessionId: other.id },
      ])
      .returning();
    state.actor = "captain";
    if (mode === "guest") {
      await state.db.insert(schema.guestEventOtp).values({
        matchSessionId: event.id,
        email,
        otp: "123456",
        expiresAt: new Date(Date.now() + 60000),
      });
      expect(
        await verifyGuestOTP(
          event.id,
          email,
          "123456",
          "Rui",
          event.shareToken,
        ),
      ).toMatchObject({ success: true, status: "reserve" });
    } else {
      expect(await confirmUserAttendance(event.id)).toMatchObject({
        success: true,
        status: "reserve",
      });
    }
    const claimed = await state.db.query.attendance.findFirst({
      where: eq(schema.attendance.id, invitation.id),
    });
    expect(claimed).toMatchObject({ playerId: "captain", status: "reserve" });
    state.actor = "owner";
    expect((await roster(event.id)).pending).toHaveLength(2);
    expect((await roster(other.id)).pending).toHaveLength(2);
    // Simulate older duplicate invitations alongside the verified response.
    await state.db
      .insert(schema.attendance)
      .values({ ...pending, matchSessionId: event.id });
    const result = await roster(event.id);
    expect(result.pending).toHaveLength(2);
    expect(result.reserves).toHaveLength(1);
    expect(JSON.stringify(result)).not.toContain("@example.test");
    expect(await getPublicEventAvailability(event.id)).toMatchObject({
      success: true,
      data: { pendingCount: 2, reserveCount: 1 },
    });
    if (mode === "guest") {
      expect(
        (await managerRemoveParticipant(event.id, "captain", "reserve"))
          .success,
      ).toBe(true);
    } else {
      state.actor = "captain";
      expect((await cancelUserAttendance(event.id)).success).toBe(true);
      state.actor = "owner";
    }
    const after = (await roster(event.id)).pending;
    expect(after).toEqual(expect.arrayContaining(result.pending));
    // Cancelling is an answer: the captain stays listed, as an absence.
    expect(
      after
        .filter(entry => !result.pending.some(({ id }) => id === entry.id))
        .map(entry => entry.status),
    ).toEqual(mode === "guest" ? [] : ["unavailable"]);
    expect((await roster(other.id)).pending).toHaveLength(2);
    expect(await getPublicEventAvailability(event.id)).toMatchObject({
      success: true,
      data: { pendingCount: 2, reserveCount: 0 },
    });
  });

  it("keeps other people's payments private and checks the right to review every time", async () => {
    const event = await fixture();
    await state.db.insert(schema.teamMembers).values([
      { teamId: event.teamId, playerId: "recipient" },
      { teamId: event.teamId, playerId: "player" },
    ]);
    const [reservation] = await state.db
      .insert(schema.matchReservations)
      .values({ playerId: "player", matchSessionId: event.id })
      .returning();
    await state.db.insert(schema.payments).values({
      matchReservationId: reservation.id,
      amountCents: 500,
      method: "transfer",
      status: "approved",
    });
    for (const actor of ["recipient", "player", "private", "owner"]) {
      state.actor = actor;
      const result = await roster(event.id);
      expect(result.management?.reminder?.title).toBe(
        actor === "owner" ? event.title : undefined,
      );
      expect(result.confirmed[0]).toMatchObject(
        actor === "recipient"
          ? { paymentStatus: null, paymentMethod: null }
          : { paymentStatus: "approved", paymentMethod: "transfer" },
      );
      const summary = await getEventRoster(event.id);
      expect(summary.success && summary.data.main[0].status).toBe(
        actor === "recipient" ? null : "PAID",
      );
    }
    state.actor = "staff";
    for (const permissions of [
      ["communication.manage"],
      ["attendance.manage"],
      [],
    ]) {
      await client`UPDATE team_staff SET permissions = ${permissions} WHERE team_id = ${event.teamId} AND user_id = 'staff'`;
      const { management } = await roster(event.id);
      expect(Boolean(management?.reminder)).toBe(
        permissions.includes("communication.manage") ||
          permissions.includes("attendance.manage"),
      );
      expect(Boolean(management?.canManage)).toBe(
        permissions.includes("attendance.manage"),
      );
    }
    state.actor = "owner";
    // After the event only payments can still be recorded.
    expect((await roster((await fixture(true)).id)).management).toMatchObject({
      canManage: false,
      canManagePayments: true,
      reminder: null,
    });
    await client`UPDATE match_sessions SET status='cancelled' WHERE id=${event.id}`;
    expect((await roster(event.id)).management).toBeNull();
    await client`UPDATE match_sessions SET status='scheduled' WHERE id=${event.id}`;
    await client`UPDATE teams SET archived_at=now() WHERE id=${event.teamId}`;
    expect((await roster(event.id)).management).toBeNull();
  });

  it("rejects foreign guests, closed games, missing players and invalid transitions", async () => {
    const event = await fixture(),
      other = await fixture(),
      ended = await fixture(true);
    const [guest] = await state.db
      .insert(schema.attendance)
      .values({
        matchSessionId: other.id,
        guestName: "Guest",
        status: "confirmed",
      })
      .returning();
    state.actor = "owner";
    for (const [id, target] of [
      [event.id, `guest-${guest.id}`],
      [event.id, "captain"],
      [ended.id, "player"],
    ] as const) {
      expect(
        (await managerUpdateParticipantStatus(id, target, "reserve")).success,
      ).toBe(false);
      expect((await managerRemoveParticipant(id, target)).success).toBe(false);
      expect((await managerBlockParticipant(id, target)).success).toBe(false);
    }
    expect(
      (await managerUpdateParticipantStatus(event.id, "player", "pending"))
        .success,
    ).toBe(false);
    expect((await roster(other.id)).confirmed).toHaveLength(2);
    expect((await roster(event.id)).pending[0].id).toBe("recipient");
    expect(
      await state.db
        .select()
        .from(schema.fines)
        .where(eq(schema.fines.matchSessionId, event.id)),
    ).toHaveLength(0);
  });

  it("serializes promotions, never exceeds capacity and separates attendance from fines", async () => {
    const event = await fixture();
    await state.db.insert(schema.attendance).values({
      matchSessionId: event.id,
      playerId: "captain",
      status: "reserve",
    });
    await client`UPDATE team_staff SET permissions = ARRAY['attendance.manage'] WHERE team_id = ${event.teamId} AND user_id='staff'`;
    state.actor = "staff";
    expect(
      (await managerBlockParticipant(event.id, "player", 500)).success,
    ).toBe(false);
    expect(
      (await managerUpdateParticipantStatus(event.id, "captain", "confirmed"))
        .success,
    ).toBe(false);
    expect(
      (await managerUpdateParticipantStatus(event.id, "player", "reserve"))
        .success,
    ).toBe(true);
    const outcomes = await Promise.all(
      ["captain", "player"].map(id =>
        managerUpdateParticipantStatus(event.id, id, "confirmed"),
      ),
    );
    expect(outcomes.filter(r => r.success)).toHaveLength(1);
    expect((await roster(event.id)).confirmed).toHaveLength(1);
    expect(
      await state.db
        .select()
        .from(schema.fines)
        .where(eq(schema.fines.matchSessionId, event.id)),
    ).toHaveLength(0);
  });

  it("does not fine a guest who used a code without registering", async () => {
    const event = await fixture();
    await client`UPDATE match_sessions SET capacity=2 WHERE id=${event.id}`;
    const email = "guest-only@example.test";
    await state.db.insert(schema.guestEventOtp).values({
      email,
      matchSessionId: event.id,
      otp: "123456",
      expiresAt: new Date(Date.now() + 60000),
    });
    expect(
      await verifyGuestOTP(
        event.id,
        email,
        "123456",
        "Guest",
        event.shareToken,
      ),
    ).toMatchObject({ success: true, status: "confirmed" });
    state.actor = "owner";
    const guest = (await roster(event.id)).confirmed.find(
      row => row.name === "Guest",
    );
    expect(guest?.verified).toBe(false);
    if (!guest) throw new Error("Missing guest");
    expect(
      (await managerBlockParticipant(event.id, guest.id, 500)).success,
    ).toBe(false);
    expect((await roster(event.id)).confirmed).toHaveLength(2);
    expect(
      await state.db
        .select()
        .from(schema.fines)
        .where(eq(schema.fines.matchSessionId, event.id)),
    ).toHaveLength(0);
  });

  it("requires the reviewed amount and applies an authorized fine only once", async () => {
    const event = await fixture();
    state.actor = "owner";
    await client`UPDATE teams SET cancellation_fine_cents=500 WHERE id=${event.teamId}`;
    expect((await managerBlockParticipant(event.id, "player")).success).toBe(
      false,
    );
    expect(
      (await managerBlockParticipant(event.id, "player", 400)).success,
    ).toBe(false);
    const results = await Promise.all(
      [1, 2].map(() => managerBlockParticipant(event.id, "player", 500)),
    );
    expect(results.filter(result => result.success)).toHaveLength(1);
    expect(
      await state.db
        .select()
        .from(schema.fines)
        .where(eq(schema.fines.matchSessionId, event.id)),
    ).toMatchObject([{ playerId: "player", amountCents: 500 }]);
    expect((await roster(event.id)).confirmed).toHaveLength(0);
    await client`UPDATE fines SET status='waived' WHERE match_session_id=${event.id}`;
  });

  it("only lets the invited person decline a pending invitation after expiry", async () => {
    const event = await fixture(true);
    for (const actor of ["recipient", "player", "private", "owner"]) {
      state.actor = actor;
      expect(
        await confirmUserAttendance(event.id, { shareToken: event.shareToken }),
      ).toMatchObject({
        success: false,
        error: "EVENT_ENDED",
      });
      expect(await cancelUserAttendance(event.id)).toMatchObject({
        success: false,
        error: "EVENT_ENDED",
      });
      const change = {
        matchSessionId: event.id,
        shareToken: event.shareToken,
        playerId: actor,
        status: "unavailable",
      };
      expect((await upsertAttendance(change)).success).toBe(
        actor === "recipient",
      );
      expect(
        await upsertAttendance({ ...change, status: "available" }),
      ).toMatchObject({ success: false, error: { code: "EVENT_ENDED" } });
    }
    const rows = await state.db
      .select({
        id: schema.attendance.playerId,
        status: schema.attendance.status,
      })
      .from(schema.attendance)
      .where(eq(schema.attendance.matchSessionId, event.id))
      .orderBy(schema.attendance.playerId);
    expect(rows).toEqual([
      { id: "player", status: "confirmed" },
      { id: "recipient", status: "unavailable" },
    ]);
  });

  it.each([
    "refunded",
    "credited",
    "approved",
    "paid",
    "review_required",
    "paid_unverified",
  ])("preserves %s on rejoining with an account and with a guest code", async status => {
    const event = await fixture();
    state.actor = "player";
    const [existing] = await state.db
      .insert(schema.matchReservations)
      .values({
        playerId: "player",
        matchSessionId: event.id,
        status: "confirmed",
        guestAccessToken: randomUUID(),
      })
      .returning();
    const [payment] = await state.db
      .insert(schema.payments)
      .values({
        matchReservationId: existing.id,
        amountCents: 500,
        method: "transfer",
        status,
      })
      .returning();
    const expected = {
      success: true,
      status: "confirmed",
      reservationId: existing.id,
      protectedPaymentStatus: status,
    };
    expect((await cancelUserAttendance(event.id)).success).toBe(true);
    expect(
      await confirmUserAttendance(event.id, { shareToken: event.shareToken }),
    ).toMatchObject(expected);
    expect((await cancelUserAttendance(event.id)).success).toBe(true);
    const email = "player@example.test";
    await state.db.insert(schema.guestEventOtp).values({
      email,
      matchSessionId: event.id,
      otp: "123456",
      expiresAt: new Date(Date.now() + 60000),
    });
    const guest = await verifyGuestOTP(
      event.id,
      email,
      "123456",
      "Player",
      event.shareToken,
    );
    expect(guest).toMatchObject(expected);
    expect(guest).not.toHaveProperty("guestAccessToken");
    expect(
      await state.db
        .select()
        .from(schema.matchReservations)
        .where(eq(schema.matchReservations.matchSessionId, event.id)),
    ).toMatchObject([
      {
        id: existing.id,
        playerId: existing.playerId,
        status: existing.status,
        guestAccessExpiresAt: expect.any(Date),
      },
    ]);
    expect(state.cookies.get(`jogabola-guest-${event.id}`)).toBeDefined();
    expect(
      await state.db
        .select()
        .from(schema.payments)
        .where(eq(schema.payments.matchReservationId, existing.id)),
    ).toEqual([payment]);
  });

  it("keeps the absence and owes nothing while waiting again", async () => {
    const event = await fixture();
    const owed = () =>
      client`SELECT r.status FROM match_reservations r JOIN payments p ON p.match_reservation_id=r.id
        WHERE r.match_session_id=${event.id} AND r.player_id='recipient'`;
    state.actor = "player";
    expect((await cancelUserAttendance(event.id)).success).toBe(true);
    expect(
      await client`SELECT status FROM attendance WHERE match_session_id=${event.id} AND player_id='player'`,
    ).toEqual([{ status: "unavailable" }]);

    state.actor = "recipient";
    expect(await confirmUserAttendance(event.id)).toMatchObject({
      status: "confirmed",
    });
    expect(await owed()).toEqual([{ status: "reserved_unpaid" }]);
    expect((await cancelUserAttendance(event.id)).success).toBe(true);

    state.actor = "player";
    expect(await confirmUserAttendance(event.id)).toMatchObject({
      status: "confirmed",
    });
    state.actor = "recipient";
    expect(await confirmUserAttendance(event.id)).toMatchObject({
      status: "reserve",
    });
    expect(await owed()).toEqual([{ status: "cancelled" }]);

    // The place opens: the wait ends and the debt is due again.
    state.actor = "player";
    expect((await cancelUserAttendance(event.id)).success).toBe(true);
    expect(await owed()).toEqual([{ status: "reserved_unpaid" }]);
  });

  it("tells the athlete once that a fine was forgiven", async () => {
    const event = await fixture();
    const [fine] = await state.db
      .insert(schema.fines)
      .values({
        playerId: "player",
        matchSessionId: event.id,
        amountCents: 500,
        reason: "late_cancellation",
        teamPolicyApplied: true,
      })
      .returning();
    const input = { teamId: event.teamId, fineId: fine.id };
    const notices = () =>
      client`SELECT user_id, metadata->'params'->>'title' AS title FROM notification WHERE dedupe_key=${`fine:${fine.id}:waived`}`;
    state.actor = "staff";
    expect((await waiveTeamFine(input)).success).toBe(false);
    expect(await notices()).toHaveLength(0);
    state.actor = "owner";
    const results = await Promise.all([
      waiveTeamFine(input),
      waiveTeamFine(input),
    ]);
    expect(results.filter(result => result.success)).toHaveLength(1);
    expect(await notices()).toEqual([
      { user_id: "player", title: event.title },
    ]);
  });

  it("reports lost access only to whoever left a roster-only event", async () => {
    const event = await fixture();
    await client`UPDATE match_sessions SET roster_only=true, capacity=5 WHERE id=${event.id}`;
    await state.db
      .insert(schema.teamMembers)
      .values({ teamId: event.teamId, playerId: "recipient" });
    await client`UPDATE attendance SET status='confirmed' WHERE match_session_id=${event.id}`;
    state.actor = "player";
    expect(await cancelUserAttendance(event.id)).toEqual({
      success: true,
      lostAccess: true,
    });
    state.actor = "recipient";
    expect(await cancelUserAttendance(event.id)).toEqual({
      success: true,
      lostAccess: false,
    });
  });

  it("withdraws only the unanswered call-ups of whoever leaves the roster", async () => {
    const event = await fixture();
    const other = await fixture();
    await state.db.transaction(async tx => {
      await withdrawPendingCallups(tx, event.teamId, { playerId: "recipient" });
      await withdrawPendingCallups(tx, event.teamId, { playerId: "player" });
    });
    const left = (id: number) =>
      client`SELECT player_id FROM attendance WHERE match_session_id=${id} ORDER BY player_id`;
    expect(await left(event.id)).toEqual([{ player_id: "player" }]);
    expect(await left(other.id)).toHaveLength(2);
  });

  it("blocks charging a waitlisted player even if they have a reservation ID", async () => {
    const event = await fixture();
    state.actor = "recipient";
    const result = await confirmUserAttendance(event.id);
    expect(result).toMatchObject({ success: true, status: "reserve" });
    if (!result.success) throw Error("Expected waiting list reservation");
    expect(
      await createPayment({
        matchReservationId: result.reservationId,
        method: "cash",
      }),
    ).toMatchObject({
      success: false,
      error: { code: "ATTENDANCE_NOT_CONFIRMED" },
    });
    expect(await getEventMessages(event.id)).toMatchObject({
      success: false,
      error: { code: "FORBIDDEN" },
    });
    expect(
      await state.db
        .select()
        .from(schema.payments)
        .where(eq(schema.payments.matchReservationId, result.reservationId)),
    ).toHaveLength(0);
  });

  it("checks permissions again for a token, a send and every history read", async () => {
    const event = await fixture();
    const token = () =>
      getToken(
        new Request(`http://localhost/api/ably/token?eventId=${event.id}`),
      );
    provider.token.mockResolvedValue({ ok: true });
    for (const actor of ["owner", "staff", "player"]) {
      state.actor = actor;
      expect((await getEventMessages(event.id)).success).toBe(true);
      expect((await token()).status).toBe(200);
      expect(provider.token).toHaveBeenLastCalledWith({
        clientId: actor,
        capability: JSON.stringify({
          [`event-chat:${event.id}`]: ["subscribe"],
        }),
      });
    }
    await state.db
      .update(schema.teamStaff)
      .set({ permissions: [] })
      .where(eq(schema.teamStaff.teamId, event.teamId));
    for (const actor of ["staff", "private", "recipient"]) {
      state.actor = actor;
      expect((await token()).status).toBe(403);
      expect((await getEventMessages(event.id)).success).toBe(false);
      expect((await sendEventMessage(event.id, "Hello")).success).toBe(false);
    }
    await state.db
      .update(schema.teams)
      .set({ archivedAt: new Date() })
      .where(eq(schema.teams.id, event.teamId));
    state.actor = "player";
    expect((await token()).status).toBe(403);
    expect((await getEventMessages(event.id)).success).toBe(false);
    expect((await sendEventMessage(event.id, "Hello")).success).toBe(false);
  });

  it("restores the latest 100 in order and keeps a committed message on publish failure", async () => {
    const event = await fixture();
    state.actor = "owner";
    const createdAt = new Date(Date.now() - 60000);
    await state.db.insert(schema.eventMessages).values(
      Array.from({ length: 101 }, (_, index) => ({
        matchSessionId: event.id,
        authorId: "player",
        text: String(index),
        createdAt,
      })),
    );
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    provider.publish.mockRejectedValueOnce(new Error("provider"));
    try {
      const sent = await sendEventMessage(event.id, "  Hello  ");
      expect(sent.success).toBe(true);
      expect(spy).toHaveBeenCalledWith("event-chat: publish failed", {
        name: "Error",
      });
      expect(provider.publish).toHaveBeenCalledWith("changed", null);
    } finally {
      spy.mockRestore();
    }
    const history = await getEventMessages(event.id);
    if (!history.success) throw Error("History unavailable");
    expect(history.data).toHaveLength(100);
    expect(history.data[0].text).toBe("2");
    expect(history.data.at(-1)?.text).toBe("Hello");
    const id = history.data[0].id;
    expect((await deleteMyMessage(id)).success).toBe(false);
    expect((await censorMessage(id)).success).toBe(true);
    state.actor = "player";
    const masked = await getEventMessages(event.id);
    expect(masked.success && masked.data[0].text).toBe("");
  });
});
