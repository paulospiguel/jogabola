import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { setMyAthleteStatus } from "@/actions/team-staff.actions";
import * as schema from "@/db/schema";
import { TITLE_PRESETS } from "@/lib/staff-permissions";
import {
  acceptMembershipInvitation,
  createMembershipInvitation,
  listOpenInvitations,
  readMembershipInvitation,
  redactExpiredMembershipInvitations,
  revokeMembershipInvitation,
} from "../team-membership-invitations";

const state = vi.hoisted(() => ({
  db: null as unknown as PostgresJsDatabase<typeof schema>,
  actorId: "invite-player",
}));
vi.mock("@/db/client", () => ({
  get db() {
    return state.db;
  },
}));
vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: async () => ({ user: { id: state.actorId }, session: {} }),
    },
  },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const adminUrl = process.env.JOGABOLA_TEST_DATABASE_URL;
const enabled = Boolean(
  adminUrl &&
    ["localhost", "127.0.0.1", "[::1]", "postgres"].includes(
      new URL(adminUrl).hostname,
    ),
);
const ownerId = "invite-owner";
const playerId = "invite-player";
const coachId = "invite-coach";
const otherId = "invite-other";
const departingId = "invite-leaving";
const email = (userId: string) => `${userId}@example.test`;

describe.skipIf(!enabled)("team invitation consent (PostgreSQL)", () => {
  const database = `jogabola_invite_${randomUUID().replaceAll("-", "")}`;
  let admin: ReturnType<typeof postgres>;
  let client: ReturnType<typeof postgres>;
  let teamId: number;

  beforeAll(async () => {
    if (!adminUrl) throw new Error("Missing test database URL");
    admin = postgres(adminUrl, { max: 1, onnotice: () => {} });
    await admin.unsafe(`CREATE DATABASE "${database}"`);
    const url = new URL(adminUrl);
    url.pathname = `/${database}`;
    client = postgres(url.toString(), { max: 4, onnotice: () => {} });
    state.db = drizzle(client, { schema });
    const migrations = readMigrationFiles({
      migrationsFolder: "src/db/migrations/current",
    });
    await client.begin(async tx => {
      for (const migration of migrations) {
        for (const statement of migration.sql) {
          if (statement.trim()) await tx.unsafe(statement);
        }
      }
    });
    await state.db.insert(schema.user).values(
      [ownerId, playerId, coachId, otherId, departingId].map(id => ({
        id,
        name: id,
        email: email(id),
        emailVerified: id !== playerId,
      })),
    );
    const [team] = await state.db
      .insert(schema.teams)
      .values({
        name: "Equipa teste convite",
        slug: "equipa-teste-convite",
        ownerId,
      })
      .returning();
    teamId = team.id;
  }, 30000);

  afterAll(async () => {
    await client?.end({ timeout: 5 });
    if (admin) {
      await admin.unsafe(`DROP DATABASE IF EXISTS "${database}"`);
      await admin.end({ timeout: 5 });
    }
  });

  it("adds a registered athlete only after acceptance by the verified recipient", async () => {
    const invitation = await createMembershipInvitation(ownerId, {
      kind: "roster",
      teamId,
      email: email(playerId),
      name: "Atleta Teste",
      position: null,
    });
    expect(invitation.success).toBe(true);
    if (!invitation.success) return;
    const token = invitation.data.token;

    expect(await state.db.query.teamMembers.findMany()).toEqual([]);
    expect(await readMembershipInvitation(token, otherId)).toBeNull();
    expect(await acceptMembershipInvitation(token, playerId)).toMatchObject({
      success: false,
      error: { code: "INVITATION_UNAVAILABLE" },
    });

    await state.db
      .update(schema.user)
      .set({ emailVerified: true })
      .where(eq(schema.user.id, playerId));
    const attempts = await Promise.all([
      acceptMembershipInvitation(token, playerId),
      acceptMembershipInvitation(token, playerId),
    ]);
    expect(attempts.every(attempt => attempt.success)).toBe(true);
    expect(await state.db.query.teamMembers.findMany()).toMatchObject([
      { teamId, playerId },
    ]);
    expect(await state.db.query.teamStaffEvents.findMany()).toMatchObject([
      { type: "membership_invitation_accepted", actorUserId: playerId },
    ]);
  });

  it("invites a coach directly without adding a player to the squad", async () => {
    const input = {
      kind: "staff",
      teamId,
      email: email(coachId),
      name: "Treinador Teste",
      title: "coach",
      joinRoster: false,
    } as const;
    expect(await createMembershipInvitation(otherId, input)).toMatchObject({
      success: false,
      error: { code: "FORBIDDEN" },
    });
    const invitation = await createMembershipInvitation(ownerId, input);
    expect(invitation.success).toBe(true);
    if (!invitation.success) return;
    expect(
      await acceptMembershipInvitation(invitation.data.token, coachId),
    ).toMatchObject({ success: true });
    expect(await state.db.query.teamStaff.findMany()).toMatchObject([
      {
        teamId,
        userId: coachId,
        title: "coach",
        permissions: TITLE_PRESETS.coach,
      },
    ]);
    expect(
      await state.db.query.teamMembers.findFirst({
        where: eq(schema.teamMembers.playerId, coachId),
      }),
    ).toBeUndefined();
  });

  it("withdraws an unanswered invitation and frees its address", async () => {
    const input = {
      kind: "staff",
      teamId,
      email: "wrong@example.test",
      name: "Email Errado",
      title: "coach",
      joinRoster: false,
    } as const;
    const sent = await createMembershipInvitation(ownerId, input);
    if (!sent.success) throw new Error(sent.error.code);
    expect(await listOpenInvitations(otherId, teamId, "staff")).toMatchObject({
      success: false,
    });
    const open = await listOpenInvitations(ownerId, teamId, "staff");
    if (!open.success) throw new Error("Missing invitations");
    expect(open.data).toMatchObject([{ email: "wrong@example.test" }]);
    const [{ id }] = open.data;
    expect(await revokeMembershipInvitation(otherId, id)).toMatchObject({
      success: false,
    });
    expect(await revokeMembershipInvitation(ownerId, id)).toMatchObject({
      success: true,
    });
    expect(await revokeMembershipInvitation(ownerId, id)).toMatchObject({
      success: false,
    });
    expect(await listOpenInvitations(ownerId, teamId, "staff")).toEqual({
      success: true,
      data: [],
    });
    const again = await createMembershipInvitation(ownerId, input);
    if (!again.success) throw new Error(again.error.code);

    await state.db.insert(schema.user).values({
      id: "invite-newcomer",
      name: "",
      email: "wrong@example.test",
      emailVerified: true,
    });
    expect(
      await acceptMembershipInvitation(sent.data.token, "invite-newcomer"),
    ).toMatchObject({ success: false });
    expect(
      await acceptMembershipInvitation(again.data.token, "invite-newcomer"),
    ).toMatchObject({ success: true });
    expect(
      await state.db.query.user.findFirst({
        where: eq(schema.user.id, "invite-newcomer"),
      }),
    ).toMatchObject({
      name: "Email Errado",
      onboardingCompleted: true,
      role: "captain",
    });
  });

  it("holds the last roster place for an invitation until the recipient accepts", async () => {
    const [team] = await state.db
      .insert(schema.teams)
      .values({ name: "Plantel completo", slug: "plantel-completo", ownerId })
      .returning();
    await client`
      insert into players (id, display_name, team_id)
      select 'full-roster-' || n, 'Atleta ' || n, ${team.id}
      from generate_series(1, 24) n
    `;
    const rosterInvite = {
      kind: "roster",
      teamId: team.id,
      email: email(playerId),
      name: "Atleta Teste",
      position: null,
    } as const;
    const invitation = await createMembershipInvitation(ownerId, rosterInvite);
    expect(invitation.success).toBe(true);
    if (!invitation.success) return;

    state.actorId = ownerId;
    expect(
      await setMyAthleteStatus({ teamId: team.id, isAthlete: true }),
    ).toMatchObject({
      success: false,
      error: { code: "PLAYER_LIMIT_REACHED" },
    });
    expect(
      await createMembershipInvitation(ownerId, {
        ...rosterInvite,
        email: email(otherId),
      }),
    ).toMatchObject({
      success: false,
      error: { code: "PLAYER_LIMIT_REACHED" },
    });
    expect(
      await createMembershipInvitation(ownerId, {
        kind: "staff",
        teamId: team.id,
        email: email(coachId),
        name: "Treinador Teste",
        title: "coach",
        joinRoster: false,
      }),
    ).toMatchObject({ success: true });

    await state.db
      .update(schema.user)
      .set({ emailVerified: true })
      .where(eq(schema.user.id, playerId));
    expect(
      await acceptMembershipInvitation(invitation.data.token, playerId),
    ).toMatchObject({ success: true, data: { teamId: team.id } });
    expect(
      await state.db.query.teamMembers.findMany({
        where: eq(schema.teamMembers.teamId, team.id),
      }),
    ).toMatchObject([{ teamId: team.id, playerId }]);
  });

  it("lets a player leave without deleting their recorded attendance", async () => {
    state.actorId = departingId;
    await state.db
      .insert(schema.teamMembers)
      .values({ teamId, playerId: departingId });
    const [matchSession] = await state.db
      .insert(schema.matchSessions)
      .values({
        teamId,
        title: "Treino Histórico",
        location: "Campo",
        startsAt: new Date(),
      })
      .returning({ id: schema.matchSessions.id });
    await state.db.insert(schema.attendance).values({
      matchSessionId: matchSession.id,
      playerId: departingId,
      status: "confirmed",
    });
    expect(
      await setMyAthleteStatus({
        teamId,
        isAthlete: false,
        expectedAccountId: departingId,
      }),
    ).toMatchObject({
      success: true,
    });
    expect(
      await state.db.query.teamMembers.findFirst({
        where: eq(schema.teamMembers.playerId, departingId),
      }),
    ).toBeUndefined();
    expect(
      await state.db.query.attendance.findFirst({
        where: eq(schema.attendance.playerId, departingId),
      }),
    ).toMatchObject({ matchSessionId: matchSession.id, status: "confirmed" });
  });

  it("clears expired unaccepted contacts and keeps proof of consent", async () => {
    const pending = await createMembershipInvitation(ownerId, {
      kind: "roster",
      teamId,
      name: "Convite expirado",
      email: "expired@example.test",
      position: null,
    });
    const accepted = await createMembershipInvitation(ownerId, {
      kind: "roster",
      teamId,
      name: "Convite aceite",
      email: email(otherId),
      position: null,
    });
    expect(pending.success && accepted.success).toBe(true);
    if (!pending.success || !accepted.success) return;
    expect(
      await acceptMembershipInvitation(accepted.data.token, otherId),
    ).toMatchObject({ success: true });

    const before = new Date("2026-01-01T10:00:00Z");
    for (const id of [pending.data.id, accepted.data.id]) {
      await state.db
        .update(schema.teamMembershipInvitations)
        .set({ expiresAt: before })
        .where(eq(schema.teamMembershipInvitations.id, id));
    }

    await redactExpiredMembershipInvitations();
    expect(
      await state.db.query.teamMembershipInvitations.findFirst({
        where: eq(schema.teamMembershipInvitations.id, pending.data.id),
      }),
    ).toMatchObject({
      email: "",
      name: "",
      revokedAt: expect.any(Date),
      acceptedAt: null,
    });
    expect(
      await state.db.query.teamMembershipInvitations.findFirst({
        where: eq(schema.teamMembershipInvitations.id, accepted.data.id),
      }),
    ).toMatchObject({
      acceptedBy: otherId,
      acceptedAt: expect.any(Date),
      revokedAt: null,
    });
  });
});
