import { randomUUID } from "node:crypto";
import path from "node:path";
import { eq } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { cancelUserAttendance } from "@/actions/attendance.actions";
import {
  createPayment,
  markPaymentAsRefunded,
} from "@/actions/payments/payment-lifecycle.actions";
import * as schema from "@/db/schema";
import { sendPaymentRemindersCron } from "@/lib/cron-reminders";
import { eraseAccountPersonalData } from "../account-deletion";
import { exportPersonalData } from "../account-export";
import { changeFixture, createFixture } from "../club-calendar";
import { claimRosterEmail, getRosterEmailUsage } from "../roster-email-usage";

const state = vi.hoisted(() => ({
  db: null as unknown as PostgresJsDatabase<typeof schema>,
  actor: "owner",
}));
vi.mock("@/db/client", () => ({
  get db() {
    return state.db;
  },
}));
vi.mock("@/lib/email", () => ({ sendEventReminder: vi.fn() }));
vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: async () => ({
        session: {},
        user: {
          id: state.actor,
          name: state.actor,
          email: `${state.actor}@example.test`,
        },
      }),
    },
  },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/callup-email-delivery", () => ({
  scheduleCallupEmails: vi.fn(),
}));
vi.mock("@/lib/analytics-server", () => ({
  trackServerEvent: vi.fn().mockResolvedValue(undefined),
}));

const testUrl = process.env.JOGABOLA_TEST_DATABASE_URL;
const enabled = Boolean(
  testUrl &&
    ["localhost", "127.0.0.1", "[::1]", "postgres"].includes(
      new URL(testUrl).hostname,
    ),
);

describe.skipIf(!enabled)(
  "platform audit data protections (PostgreSQL)",
  () => {
    const name = `jogabola_audit_${randomUUID().replaceAll("-", "")}`;
    let administrator: ReturnType<typeof postgres>;
    let client: ReturnType<typeof postgres>;
    let teamId: number;

    beforeAll(async () => {
      if (!testUrl) throw new Error("Missing local database URL");
      administrator = postgres(testUrl, { max: 1, onnotice: () => {} });
      await administrator.unsafe(`CREATE DATABASE "${name}"`);
      const url = new URL(testUrl);
      url.pathname = `/${name}`;
      client = postgres(url.toString(), { max: 8, onnotice: () => {} });
      state.db = drizzle(client, { schema });
      const migrationsFolder = path.resolve("src/db/migrations/current");
      await client.begin(async tx => {
        for (const migration of readMigrationFiles({ migrationsFolder })) {
          for (const statement of migration.sql) {
            if (statement.trim()) await tx.unsafe(statement);
          }
        }
      });
      const identities = ["owner", "athlete", "other", "erase-me"];
      await state.db
        .insert(schema.user)
        .values(
          identities.map(id => ({ id, name: id, email: `${id}@example.test` })),
        );
      const [team] = await state.db
        .insert(schema.teams)
        .values({ slug: "audit-team", name: "Audit team", ownerId: "owner" })
        .returning({ id: schema.teams.id });
      teamId = team.id;
    }, 30_000);

    afterAll(async () => {
      await client?.end({ timeout: 5 });
      if (administrator) {
        await administrator.unsafe(`DROP DATABASE IF EXISTS "${name}"`);
        await administrator.end({ timeout: 5 });
      }
    });

    async function createPaidEvent(title: string) {
      const [event] = await state.db
        .insert(schema.matchSessions)
        .values({
          teamId,
          title,
          location: "Test field",
          startsAt: new Date(Date.now() + 3_600_000),
          capacity: 5,
          paymentRequired: true,
          paymentDeadlineHours: 2,
          priceCents: 500,
        })
        .returning({ id: schema.matchSessions.id });
      return event.id;
    }

    it("reserves owner email quota across parallel attempts and resets at a new month", async () => {
      const now = new Date("2026-12-01T10:00:00Z");
      const trySend = (time = now) =>
        state.db.transaction(tx => claimRosterEmail(tx, "owner", 2, time));
      const concurrent = await Promise.all([trySend(), trySend()]);
      expect(concurrent.sort()).toEqual(["ROSTER_EMAIL_COOLDOWN", "allowed"]);
      expect(await trySend(new Date("2026-12-01T10:00:06Z"))).toBe("allowed");
      expect(await trySend(new Date("2026-12-01T10:00:12Z"))).toBe(
        "ROSTER_EMAIL_MONTHLY_LIMIT",
      );
      expect(await getRosterEmailUsage("owner", now)).toBe(2);

      const nextMonth = new Date("2027-01-01T10:00:00Z");
      expect(await trySend(nextMonth)).toBe("allowed");
      expect(await getRosterEmailUsage("owner", nextMonth)).toBe(1);
    });

    it("deduplicates one overdue payment per event under concurrent cron calls", async () => {
      const first = await createPaidEvent("Training A");
      const second = await createPaidEvent("Training B");
      await state.db.insert(schema.attendance).values(
        [first, second].map(matchSessionId => ({
          matchSessionId,
          playerId: "athlete",
          status: "confirmed",
        })),
      );
      await state.db.insert(schema.notifications).values({
        userId: "athlete",
        type: "payment_deadline_reminder",
        title: "Existing reminder",
        message: "Existing reminder",
        metadata: { eventId: first },
      });

      const runs = await Promise.all([
        sendPaymentRemindersCron(),
        sendPaymentRemindersCron(),
        sendPaymentRemindersCron(),
      ]);
      expect(runs.reduce((sum, run) => sum + run.sent, 0)).toBe(1);
      const reminders = await state.db
        .select()
        .from(schema.notifications)
        .where(eq(schema.notifications.userId, "athlete"));
      expect(reminders.map(row => row.metadata)).toEqual(
        expect.arrayContaining([
          { eventId: first },
          expect.objectContaining({ eventId: second }),
        ]),
      );
      expect(reminders).toHaveLength(2);
    });

    async function createPaymentFixture(
      status: "pending" | "approved" = "pending",
    ) {
      const matchSessionId = await createPaidEvent("Payment fixture");
      await state.db.insert(schema.attendance).values({
        matchSessionId,
        playerId: "athlete",
        status: "confirmed",
      });
      const [reservation] = await state.db
        .insert(schema.matchReservations)
        .values({ matchSessionId, playerId: "athlete" })
        .returning();
      const [payment] = await state.db
        .insert(schema.payments)
        .values({
          matchReservationId: reservation.id,
          method: "mbway",
          status,
          amountCents: 500,
        })
        .returning();
      return { payment, reservation, matchSessionId };
    }

    it("keeps a cancelled place from declaring a payment", async () => {
      const { payment, reservation, matchSessionId } =
        await createPaymentFixture();
      state.actor = "athlete";
      await expect(cancelUserAttendance(matchSessionId)).resolves.toEqual({
        success: true,
      });
      const [cancelled] = await state.db
        .select()
        .from(schema.matchReservations)
        .where(eq(schema.matchReservations.id, reservation.id));
      expect(cancelled.status).toBe("cancelled");

      await expect(
        createPayment({
          matchReservationId: reservation.id,
          method: "mbway",
          declared: true,
        }),
      ).resolves.toEqual({
        success: false,
        error: { code: "ATTENDANCE_NOT_CONFIRMED" },
      });
      const [unchanged] = await state.db
        .select()
        .from(schema.payments)
        .where(eq(schema.payments.id, payment.id));
      expect(unchanged.status).toBe("pending");
    });

    it("only refunds settled payments and refuses repeated transitions", async () => {
      const { payment: pending } = await createPaymentFixture();
      const { payment: approved } = await createPaymentFixture("approved");
      state.actor = "owner";
      await expect(markPaymentAsRefunded(pending.id)).resolves.toEqual({
        success: false,
        error: "PAYMENT_CHANGED",
      });
      await expect(markPaymentAsRefunded(approved.id)).resolves.toEqual({
        success: true,
      });
      await expect(markPaymentAsRefunded(approved.id)).resolves.toEqual({
        success: false,
        error: "PAYMENT_CHANGED",
      });
      const [refunded] = await state.db
        .select()
        .from(schema.payments)
        .where(eq(schema.payments.id, approved.id));
      expect(refunded).toMatchObject({ status: "refunded", amountCents: 500 });
    });

    it("updates and cancels the linked callup while recording both changes", async () => {
      const eventId = await createPaidEvent("Linked callup");
      const [club] = await state.db
        .insert(schema.clubs)
        .values({ name: "Synthetic Club", ownerId: "owner" })
        .returning();
      await state.db
        .update(schema.teams)
        .set({ clubId: club.id })
        .where(eq(schema.teams.id, teamId));
      await state.db
        .insert(schema.clubMembers)
        .values({ clubId: club.id, userId: "owner", role: "admin" });
      const [season] = await state.db
        .insert(schema.seasons)
        .values({ clubId: club.id, name: "Season" })
        .returning();
      const [opponent] = await state.db
        .insert(schema.opponents)
        .values({ clubId: club.id, name: "Opponent" })
        .returning();

      const initialDate = new Date(Date.now() + 3_600_000).toISOString();
      const created = await createFixture(state.db, "owner", {
        teamId,
        seasonId: season.id,
        opponentId: opponent.id,
        competitionName: "Competition",
        startsAt: initialDate,
        matchSessionId: eventId,
      });
      if (!created.success) throw new Error(created.error.code);
      const revisedDate = new Date(Date.now() + 7_200_000).toISOString();
      const revised = await changeFixture(state.db, "owner", {
        fixtureId: created.data.id,
        version: created.data.version,
        action: "edit",
        opponentId: opponent.id,
        competitionName: "Revised competition",
        startsAt: revisedDate,
      });
      if (!revised.success) throw new Error(revised.error.code);
      const [rescheduled] = await state.db
        .select()
        .from(schema.matchSessions)
        .where(eq(schema.matchSessions.id, eventId));
      expect(rescheduled.startsAt.toISOString()).toBe(revisedDate);

      const cancelled = await changeFixture(state.db, "owner", {
        fixtureId: revised.data.id,
        version: revised.data.version,
        action: "cancel",
      });
      expect(cancelled.success).toBe(true);
      const [callup] = await state.db
        .select()
        .from(schema.matchSessions)
        .where(eq(schema.matchSessions.id, eventId));
      expect(callup.status).toBe("cancelled");
      const history = await state.db
        .select()
        .from(schema.fixtureChanges)
        .where(eq(schema.fixtureChanges.fixtureId, created.data.id));
      expect(history).toHaveLength(2);
      expect(history.map(change => change.actorId)).toEqual(["owner", "owner"]);
    });

    it("exports the account's data and retains settled amounts after removing its identity", async () => {
      const eventId = await createPaidEvent("Training C");
      const [reservation] = await state.db
        .insert(schema.matchReservations)
        .values({
          playerId: "erase-me",
          matchSessionId: eventId,
          guestAccessToken: "synthetic-guest-credential",
        })
        .returning();
      await state.db.insert(schema.payments).values({
        matchReservationId: reservation.id,
        method: "cash",
        status: "approved",
        amountCents: 500,
      });
      const exported = await exportPersonalData("erase-me");
      expect(exported?.payments).toEqual([
        expect.objectContaining({
          eventId,
          amountCents: 500,
          status: "approved",
        }),
      ]);
      expect(JSON.stringify(exported)).not.toContain(
        "synthetic-guest-credential",
      );
      expect((await exportPersonalData("other"))?.payments).toEqual([]);

      await state.db.transaction(tx =>
        eraseAccountPersonalData(
          tx,
          { id: "erase-me", email: "erase-me@example.test" },
          new Date(),
        ),
      );
      const [anonymized] = await state.db
        .select()
        .from(schema.user)
        .where(eq(schema.user.id, "erase-me"));
      expect(anonymized).toMatchObject({
        email: expect.stringMatching(/@deleted\.invalid$/),
        anonymizedAt: expect.any(Date),
      });
      const [payment] = await state.db
        .select()
        .from(schema.payments)
        .where(eq(schema.payments.matchReservationId, reservation.id));
      expect(payment).toMatchObject({ status: "approved", amountCents: 500 });
      expect(await exportPersonalData("erase-me")).toBeNull();
    });
  },
);
