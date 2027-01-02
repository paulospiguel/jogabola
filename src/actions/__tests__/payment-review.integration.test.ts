import { randomUUID } from "node:crypto";
import path from "node:path";
import { eq } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as schema from "@/db/schema";
import {
  createPayment,
  updatePaymentStatus,
} from "../payments/payment-lifecycle.actions";
import { requestPaymentProof } from "../payments/payment-proofs.actions";
import {
  getPaymentById,
  getTeamPayments,
} from "../payments/payment-queries.actions";

const state = vi.hoisted(() => ({
  db: null as unknown as PostgresJsDatabase<typeof schema>,
  actor: "owner",
  send: vi.fn(),
  track: vi.fn(),
}));
vi.mock("@/db/client", () => ({
  get db() {
    return state.db;
  },
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: async () =>
        state.actor
          ? {
              user: {
                id: state.actor,
                name: state.actor,
                email: `${state.actor}@example.test`,
              },
            }
          : null,
    },
  },
}));
vi.mock("@/lib/email", () => ({ sendPaymentProofRequest: state.send }));
vi.mock("@/lib/analytics-server", () => ({ trackServerEvent: state.track }));
vi.mock("@/lib/s3", () => ({
  getPresignedUploadUrl: vi.fn(),
  getR2PublicUrl: vi.fn(),
}));
vi.mock("@/lib/notifications", () => ({
  notifyPaymentValidationRequired: vi.fn(),
}));

const adminUrl = process.env.JOGABOLA_TEST_DATABASE_URL;
const enabled =
  adminUrl &&
  ["localhost", "127.0.0.1", "[::1]", "postgres"].includes(
    new URL(adminUrl).hostname,
  );

describe.skipIf(!enabled)("charge reviews (PostgreSQL)", () => {
  const name = `jogabola_review_${randomUUID().replaceAll("-", "")}`;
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
    await state.db.insert(schema.user).values(
      ["owner", "payer", "staff", "outsider"].map(id => ({
        id,
        name: id,
        email: `${id}@example.test`,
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

  async function fixture() {
    state.actor = "owner";
    state.send.mockReset().mockResolvedValue({ success: true });
    state.track.mockReset().mockResolvedValue(undefined);
    const db = state.db;
    const [team] = await db
      .insert(schema.teams)
      .values({ slug: randomUUID(), name: "Test", ownerId: "owner" })
      .returning();
    const teamId = team.id;
    await db.insert(schema.teamMembers).values({ teamId, playerId: "payer" });
    await db
      .insert(schema.teamStaff)
      .values({ teamId, userId: "staff", permissions: ["payments.manage"] });
    await db.insert(schema.teamPaymentSettings).values({
      teamId,
      transferEnabled: true,
      transferName: "Club",
      transferIban: "PT50 0000 0000 1234",
    });
    const [event] = await db
      .insert(schema.matchSessions)
      .values({
        teamId,
        title: "Game",
        location: "Field",
        startsAt: new Date(),
        transferRequiresProof: false,
      })
      .returning();
    const [spot] = await db
      .insert(schema.matchReservations)
      .values({ matchSessionId: event.id, playerId: "payer" })
      .returning();
    const [payment] = await db
      .insert(schema.payments)
      .values({
        matchReservationId: spot.id,
        amountCents: 725,
        method: "transfer",
        status: "review_required",
      })
      .returning();
    const list = async () => {
      const res = await getTeamPayments({ teamId });
      if (!res.success) throw new Error("Cannot read charges");
      return res.data;
    };
    const [row] = await list();
    const input = {
      paymentId: payment.id,
      version: row.version,
      reviewerId: state.actor,
      amountCents: 725,
      currency: "EUR",
      status: "approved",
    };
    const read = async () =>
      (
        await db
          .select()
          .from(schema.payments)
          .where(eq(schema.payments.id, payment.id))
      )[0];
    return { teamId, list, row, input, read, event, spot };
  }

  it("limits the recipient to managers and the upload to the payer", async () => {
    const { row, input, list } = await fixture();
    expect(row.destination).toEqual({ name: "Club", suffix: "1234" });
    expect(row.canSubmitProof).toBe(false);
    expect(await getPaymentById(input.paymentId)).toMatchObject({
      success: true,
      data: { canSubmitProof: false },
    });
    state.actor = "payer";
    expect(await getPaymentById(input.paymentId)).toMatchObject({
      success: true,
      data: { canSubmitProof: true, transferRequiresProof: false },
    });
    const [personal] = await list();
    expect(personal.canSubmitProof).toBe(true);
    expect(personal).not.toHaveProperty("destination");
    expect(personal).not.toHaveProperty("reviewerId");
    expect(
      (await updatePaymentStatus({ ...input, reviewerId: "payer" })).success,
    ).toBe(false);
  });

  it("requires the same manager, amount, currency, active team and permission", async () => {
    const { teamId, input, read } = await fixture();
    for (const changes of [
      { amountCents: 700 },
      { currency: "USD" },
      { reviewerId: "staff" },
    ]) {
      expect(
        (await updatePaymentStatus({ ...input, ...changes })).success,
      ).toBe(false);
    }
    state.actor = "staff";
    expect((await updatePaymentStatus(input)).success).toBe(false);
    expect((await requestPaymentProof(input)).success).toBe(false);
    await state.db
      .delete(schema.teamStaff)
      .where(eq(schema.teamStaff.teamId, teamId));
    expect(
      (await updatePaymentStatus({ ...input, reviewerId: "staff" })).success,
    ).toBe(false);
    state.actor = "owner";
    await state.db
      .update(schema.teams)
      .set({ archivedAt: new Date() })
      .where(eq(schema.teams.id, teamId));
    expect((await updatePaymentStatus(input)).success).toBe(false);
    expect((await requestPaymentProof(input)).success).toBe(false);
    state.actor = "payer";
    expect(await getPaymentById(input.paymentId)).toMatchObject({
      success: true,
      data: { canSubmitProof: false },
    });
    expect((await read()).status).toBe("review_required");
    expect(state.send).not.toHaveBeenCalled();
  });

  it("rejects a changed destination even with an identical suffix", async () => {
    const { teamId, input, read, list } = await fixture();
    await state.db
      .update(schema.teamPaymentSettings)
      .set({ transferName: "New", transferIban: "PT50 5555 5555 1234" })
      .where(eq(schema.teamPaymentSettings.teamId, teamId));
    expect((await list())[0].version).not.toBe(input.version);
    expect(await updatePaymentStatus(input)).toMatchObject({
      success: false,
      error: { code: "PAYMENT_CHANGED" },
    });
    expect((await read()).status).toBe("review_required");
  });

  it("allows one decision on two tabs and keeps the outcome after a lost response", async () => {
    const { input, read } = await fixture();
    state.track.mockRejectedValue(new Error("offline"));
    const results = await Promise.all([
      updatePaymentStatus(input),
      updatePaymentStatus(input),
    ]);
    expect(results.filter(x => x.success)).toHaveLength(1);
    expect(state.track).toHaveBeenCalledTimes(1);
    expect(
      (await updatePaymentStatus({ ...input, status: "rejected" })).success,
    ).toBe(false);
    expect(await read()).toMatchObject({
      status: "approved",
      markedByUserId: "owner",
    });
  });

  it("sends a single request per version and preserves the payment status", async () => {
    const { input, read, list } = await fixture();
    const result = await Promise.all([
      requestPaymentProof(input),
      requestPaymentProof(input),
    ]);
    expect(result.filter(item => item.success)).toHaveLength(1);
    expect((await requestPaymentProof(input)).success).toBe(false);
    expect(state.send).toHaveBeenCalledTimes(1);
    expect(await read()).toMatchObject({
      proofRequestStatus: "sent",
      status: "review_required",
      markedByUserId: null,
    });
    expect((await list())[0].version).not.toBe(input.version);
  });

  it("requires a fresh, explicit resend after an interrupted request", async () => {
    const { input, list, read } = await fixture();
    const updateClaim = (when: Date) =>
      state.db
        .update(schema.payments)
        .set({ proofRequestStatus: "sending", proofRequestStartedAt: when })
        .where(eq(schema.payments.id, input.paymentId));
    await updateClaim(new Date());
    const [active] = await list();
    expect(active.proofRequestStatus).toBe("sending");
    expect(
      (
        await requestPaymentProof({
          ...input,
          version: active.version,
          confirmResend: true,
        })
      ).success,
    ).toBe(false);
    await updateClaim(new Date(Date.now() - 6 * 60 * 1000));
    const [expired] = await list();
    expect(expired.proofRequestStatus).toBe("unknown");
    const fresh = { ...input, version: expired.version };
    expect((await requestPaymentProof(fresh)).success).toBe(false);
    expect(state.send).not.toHaveBeenCalled();
    expect(
      (await requestPaymentProof({ ...fresh, confirmResend: true })).success,
    ).toBe(true);
    expect(state.send).toHaveBeenCalledTimes(1);
    expect((await read()).proofRequestStatus).toBe("sent");
  });

  it("discards a late email acknowledgement after the payer changes method", async () => {
    const { input, list, event, spot, read } = await fixture();
    await state.db.insert(schema.attendance).values({
      matchSessionId: event.id,
      playerId: "payer",
      status: "confirmed",
    });
    await state.db
      .update(schema.matchSessions)
      .set({ priceCents: 725 })
      .where(eq(schema.matchSessions.id, event.id));
    await state.db
      .update(schema.payments)
      .set({ status: "pending" })
      .where(eq(schema.payments.id, input.paymentId));
    const [active] = await list();
    state.send.mockImplementationOnce(async () => {
      state.actor = "payer";
      const changed = await createPayment({
        matchReservationId: spot.id,
        method: "mbway",
      });
      state.actor = "owner";
      return { success: changed.success };
    });
    const result = await requestPaymentProof({
      ...input,
      version: active.version,
    });
    expect(result).toMatchObject({
      success: false,
      error: { code: "PAYMENT_CHANGED" },
    });
    expect(state.send).toHaveBeenCalledTimes(1);
    expect(await read()).toMatchObject({
      method: "mbway",
      proofRequestStatus: null,
      proofRequestStartedAt: null,
      status: "pending",
    });
  });

  it("does not replay an email if the provider outcome is uncertain", async () => {
    const { input, read } = await fixture();
    state.send.mockRejectedValueOnce(new Error("timeout"));
    expect((await requestPaymentProof(input)).success).toBe(false);
    expect((await requestPaymentProof(input)).success).toBe(false);
    expect(state.send).toHaveBeenCalledTimes(1);
    expect((await read()).proofRequestStatus).toBe("unknown");
  });
});
