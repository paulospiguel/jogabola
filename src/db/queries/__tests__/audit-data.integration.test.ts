import { randomUUID } from "node:crypto";
import path from "node:path";
import { asc, eq, isNull, sql } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type Stripe from "stripe";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  deleteAccount,
  getAccountDeletionBlockers,
} from "@/actions/account.actions";
import { cancelUserAttendance } from "@/actions/attendance.actions";
import { deleteEvent } from "@/actions/match-sessions.actions";
import {
  createPayment,
  markPaymentAsRefunded,
} from "@/actions/payments/payment-lifecycle.actions";
import * as schema from "@/db/schema";
import { checkAndRecordOtpRateLimit } from "@/lib/auth-otp-rate-limit";
import { processStripeEvent } from "@/lib/billing/webhook";
import { scheduleDeletionEmails } from "@/lib/callup-email-delivery";
import {
  sendEventReminderCron,
  sendPaymentRemindersCron,
} from "@/lib/cron-reminders";
import { sendEventReminder } from "@/lib/email";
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
vi.mock("@/lib/email", () => ({
  sendEventReminder: vi.fn().mockResolvedValue({ success: true }),
}));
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
  scheduleDeletionEmails: vi.fn(),
}));
const stripe = vi.hoisted(() => ({
  customers: { del: vi.fn(), retrieve: vi.fn() },
  subscriptions: { retrieve: vi.fn() },
}));
vi.mock("@/lib/billing/stripe", () => ({ getStripe: () => stripe }));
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
      const identities = [
        "owner",
        "athlete",
        "other",
        "erase-me",
        "leaver",
        "waiting",
        "reminded",
      ];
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
      await expect(cancelUserAttendance(matchSessionId)).resolves.toMatchObject(
        {
          success: true,
        },
      );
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
      const eventId = await createPaidEvent("Linked callup vs Opponent");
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

      await state.db.insert(schema.attendance).values([
        { matchSessionId: eventId, playerId: "athlete", status: "invited" },
        { matchSessionId: eventId, playerId: "other", status: "unavailable" },
        { matchSessionId: eventId, playerId: "owner", status: "confirmed" },
      ]);
      const notices = async () =>
        (
          await state.db.query.notifications.findMany({
            where: sql`${schema.notifications.type} in ('callup_changed', 'callup_cancelled') and ${schema.notifications.metadata}->>'eventId' = ${String(eventId)}`,
            orderBy: asc(schema.notifications.createdAt),
          })
        ).map(row => [row.userId, row.type]);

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
      expect(await notices()).toEqual([["athlete", "callup_changed"]]);

      const [rival] = await state.db
        .insert(schema.opponents)
        .values({ clubId: club.id, name: "Rival" })
        .returning();
      const retitled = await changeFixture(state.db, "owner", {
        fixtureId: revised.data.id,
        version: revised.data.version,
        action: "edit",
        opponentId: rival.id,
        competitionName: "Revised competition",
        startsAt: revisedDate,
      });
      if (!retitled.success) throw new Error(retitled.error.code);
      expect(
        await state.db.query.matchSessions.findFirst({
          where: eq(schema.matchSessions.id, eventId),
        }),
      ).toMatchObject({ title: "Linked callup vs Rival" });
      expect(await notices()).toEqual([
        ["athlete", "callup_changed"],
        ["athlete", "callup_changed"],
      ]);

      const cancelled = await changeFixture(state.db, "owner", {
        fixtureId: retitled.data.id,
        version: retitled.data.version,
        action: "cancel",
      });
      expect(cancelled.success).toBe(true);
      const [callup] = await state.db
        .select()
        .from(schema.matchSessions)
        .where(eq(schema.matchSessions.id, eventId));
      expect(callup.status).toBe("cancelled");
      expect(await notices()).toEqual([
        ["athlete", "callup_changed"],
        ["athlete", "callup_changed"],
        ["athlete", "callup_cancelled"],
      ]);
      const open = await state.db
        .select({ kind: schema.eventCallupDeliveries.kind })
        .from(schema.eventCallupDeliveries)
        .where(isNull(schema.eventCallupDeliveries.finishedAt));
      expect(open).toEqual([{ kind: "cancelled" }]);
      const history = await state.db
        .select()
        .from(schema.fixtureChanges)
        .where(eq(schema.fixtureChanges.fixtureId, created.data.id));
      expect(history.map(change => change.actorId)).toEqual([
        "owner",
        "owner",
        "owner",
      ]);
    });

    it("warns everyone still expected when an event is deleted", async () => {
      const [event] = await state.db
        .insert(schema.matchSessions)
        .values({
          teamId,
          title: "Deleted match",
          location: "Pitch",
          startsAt: new Date(Date.now() + 86_400_000),
        })
        .returning();
      await state.db.insert(schema.attendance).values([
        { matchSessionId: event.id, playerId: "athlete", status: "invited" },
        { matchSessionId: event.id, playerId: "other", status: "declined" },
        {
          matchSessionId: event.id,
          guestName: "Guest",
          guestEmail: "guest@example.test",
          status: "confirmed",
        },
      ]);
      const results = await Promise.all([
        deleteEvent(event.id),
        deleteEvent(event.id),
      ]);
      expect(results.filter(row => row.success)).toHaveLength(1);
      expect(
        await state.db.query.notifications.findMany({
          where: eq(schema.notifications.type, "event_cancelled"),
        }),
      ).toMatchObject([{ userId: "athlete" }]);
      expect(scheduleDeletionEmails).toHaveBeenCalledTimes(1);
      const [, recipients] = vi.mocked(scheduleDeletionEmails).mock.calls[0];
      expect(recipients.map(row => row.email).sort()).toEqual([
        "athlete@example.test",
        "guest@example.test",
      ]);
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

    it("sends one sign-in code when many requests arrive together", async () => {
      const decisions = await Promise.all(
        Array.from({ length: 8 }, () =>
          checkAndRecordOtpRateLimit("burst@example.test"),
        ),
      );
      expect(decisions.filter(decision => decision.allowed)).toHaveLength(1);
    });

    it("reminds a player once per event even with reminders of other events", async () => {
      const events = [
        await createPaidEvent("Reminder A"),
        await createPaidEvent("Reminder B"),
      ];
      await state.db.insert(schema.attendance).values(
        events.map(matchSessionId => ({
          matchSessionId,
          playerId: "reminded",
          status: "confirmed",
        })),
      );
      for (const id of events)
        expect(await sendEventReminderCron(id)).toEqual({
          sent: 1,
          skipped: 0,
          failed: 0,
        });
      for (const id of events)
        expect(await sendEventReminderCron(id)).toEqual({
          sent: 0,
          skipped: 1,
          failed: 0,
        });
    });

    it("reports a reminder email that was not delivered", async () => {
      const id = await createPaidEvent("Reminder C");
      await state.db.insert(schema.attendance).values({
        matchSessionId: id,
        playerId: "reminded",
        status: "confirmed",
      });
      vi.mocked(sendEventReminder).mockResolvedValueOnce({
        success: false,
        error: new Error("synthetic"),
      });
      expect(await sendEventReminderCron(id)).toEqual({
        sent: 0,
        skipped: 0,
        failed: 1,
      });
    });

    async function createSubscriber(id: string) {
      await state.db
        .insert(schema.user)
        .values({ id, name: id, email: `${id}@example.test`, planTier: "pro" });
      await state.db
        .insert(schema.billingCustomers)
        .values({ userId: id, stripeCustomerId: `cus_${id}` });
      await state.db.insert(schema.billingSubscriptions).values({
        userId: id,
        stripeSubscriptionId: `sub_${id}`,
        stripePriceId: "price_pro_m",
        planTier: "pro",
        interval: "month",
        status: "active",
      });
      state.actor = id;
    }
    const billingRows = async (id: string) => [
      ...(await state.db
        .select()
        .from(schema.billingCustomers)
        .where(eq(schema.billingCustomers.userId, id))),
      ...(await state.db
        .select()
        .from(schema.billingSubscriptions)
        .where(eq(schema.billingSubscriptions.userId, id))),
    ];

    it("keeps the account and its plan when Stripe does not cancel", async () => {
      await createSubscriber("billed-kept");
      stripe.customers.del.mockRejectedValueOnce(new Error("timeout"));
      expect(await deleteAccount({})).toEqual({
        success: false,
        error: { code: "SUBSCRIPTION_CANCEL_FAILED" },
      });
      state.actor = "owner";

      const [kept] = await state.db
        .select()
        .from(schema.user)
        .where(eq(schema.user.id, "billed-kept"));
      expect(kept).toMatchObject({
        email: "billed-kept@example.test",
        planTier: "pro",
        anonymizedAt: null,
      });
      expect(await billingRows("billed-kept")).toHaveLength(2);
    });

    it("cancels the subscription and ignores the event Stripe sends meanwhile", async () => {
      await createSubscriber("billed-gone");
      expect(await getAccountDeletionBlockers({})).toMatchObject({
        data: { hasSubscription: true },
      });
      expect((await exportPersonalData("billed-gone"))?.subscription).toEqual(
        expect.objectContaining({ plan: "pro", status: "active" }),
      );

      vi.stubEnv("STRIPE_PRICE_PRO_MONTHLY", "price_pro_m");
      stripe.subscriptions.retrieve.mockResolvedValue({
        id: "sub_billed-gone",
        customer: "cus_billed-gone",
        status: "canceled",
        cancel_at_period_end: false,
        items: { data: [{ price: { id: "price_pro_m" } }] },
      });
      let delivery: Promise<boolean> | undefined;
      stripe.customers.del.mockImplementationOnce(async () => {
        delivery = processStripeEvent({
          id: "evt_deleted",
          type: "customer.subscription.deleted",
          data: { object: { id: "sub_billed-gone" } },
        } as unknown as Stripe.Event);
        // Let the event reach the row that the deletion holds.
        await new Promise(resolve => setTimeout(resolve, 200));
        return { deleted: true };
      });

      expect(await deleteAccount({})).toEqual({ success: true, data: null });
      expect(await delivery).toBe(true);
      vi.unstubAllEnvs();
      state.actor = "owner";

      expect(stripe.customers.del.mock.lastCall?.[0]).toBe("cus_billed-gone");
      expect(await billingRows("billed-gone")).toEqual([]);
      const [gone] = await state.db
        .select()
        .from(schema.user)
        .where(eq(schema.user.id, "billed-gone"));
      expect(gone).toMatchObject({
        planTier: "free",
        anonymizedAt: expect.any(Date),
      });
    });

    it("deletes an account without leaving its place, payout or invitation data", async () => {
      const [archived] = await state.db
        .insert(schema.teams)
        .values({
          slug: "archived-team",
          name: "Archived team",
          ownerId: "leaver",
          archivedAt: new Date(),
        })
        .returning();
      await state.db.insert(schema.teamPaymentSettings).values({
        teamId: archived.id,
        mbwayEnabled: true,
        mbwayPhone: "910000000",
        mbwayName: "Leaver",
        transferIban: "PT50000201231234567890154",
        transferName: "Leaver",
      });
      await state.db.insert(schema.teamMembershipInvitations).values({
        teamId,
        email: "leaver@example.test",
        name: "Leaver",
        tokenDigest: "synthetic-digest",
        kind: "roster",
        joinRoster: true,
        expiresAt: new Date(Date.now() + 86_400_000),
      });
      const eventId = await createPaidEvent("Full game");
      await state.db
        .update(schema.matchSessions)
        .set({ capacity: 1 })
        .where(eq(schema.matchSessions.id, eventId));
      await state.db.insert(schema.attendance).values([
        { matchSessionId: eventId, playerId: "leaver", status: "confirmed" },
        {
          matchSessionId: eventId,
          playerId: "waiting",
          status: "reserve",
          waitlistedAt: new Date(),
        },
      ]);
      await state.db.insert(schema.fines).values({
        playerId: "leaver",
        matchSessionId: eventId,
        amountCents: 300,
        reason: "no_show",
      });

      const exported = await exportPersonalData("leaver");
      expect(exported?.fines).toEqual([
        expect.objectContaining({ amountCents: 300, reason: "no_show" }),
      ]);
      expect(exported?.payoutDetails).toEqual([
        expect.objectContaining({ mbwayPhone: "910000000" }),
      ]);
      expect(exported?.invitations).toHaveLength(1);
      expect(JSON.stringify(exported)).not.toContain("synthetic-digest");

      state.actor = "leaver";
      expect(await deleteAccount({})).toEqual({ success: true, data: null });
      state.actor = "owner";

      const places = await state.db
        .select()
        .from(schema.attendance)
        .where(eq(schema.attendance.matchSessionId, eventId));
      expect(places).toEqual([
        expect.objectContaining({ playerId: "waiting", status: "confirmed" }),
      ]);
      const [payout] = await state.db
        .select()
        .from(schema.teamPaymentSettings)
        .where(eq(schema.teamPaymentSettings.teamId, archived.id));
      expect(payout).toMatchObject({
        mbwayEnabled: false,
        mbwayPhone: null,
        mbwayName: null,
        transferIban: null,
        transferName: null,
      });
      const [invitation] = await state.db
        .select()
        .from(schema.teamMembershipInvitations)
        .where(
          eq(schema.teamMembershipInvitations.tokenDigest, "synthetic-digest"),
        );
      expect(invitation).toMatchObject({ email: "", name: "" });
      expect(invitation.revokedAt).toBeInstanceOf(Date);
      const kept = await state.db
        .select()
        .from(schema.fines)
        .where(eq(schema.fines.playerId, "leaver"));
      expect(kept).toHaveLength(1);
    });
  },
);
