import { randomUUID } from "node:crypto";
import path from "node:path";
import { eq } from "drizzle-orm";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  createClubWithTeam,
  listVisibleClubTeams,
} from "@/db/queries/club-calendar";
import { archiveClub, reactivateClub } from "@/db/queries/club-lifecycle";
import { createMatchSessionsWithPayout } from "@/db/queries/match-sessions";
import {
  getPublicPlayerProfile,
  getVerifiedHistory,
} from "@/db/queries/player-profile";
import { reactivateTeam } from "@/db/queries/team-lifecycle";
import * as schema from "@/db/schema";
import { getMyJourney } from "@/features/journey/server";
import { saveTeamPage } from "@/features/team-page/actions";
import { publishedTeam } from "@/features/team-page/data";
import { initialPage } from "@/features/team-page/model";
import { sendEmail } from "@/lib/email";
import {
  hidePublicProfile,
  savePublicProfile,
} from "../player-profile.actions";
import { getMyRating, saveSelfAssessment } from "../player-ratings.actions";
import { updateUserProfile } from "../profile.actions";
import { upsertTeamPaymentSettings } from "../team-payment-settings.actions";
import { promoteToStaff, setMyAthleteStatus } from "../team-staff.actions";
import {
  acceptOwnershipTransferById,
  requestOwnershipTransfer,
} from "../team-transfer.actions";
import {
  addPlayerToRoster,
  createTeam as createOwnedTeam,
  getUserPlanTier,
  removePlayerFromRoster,
} from "../teams.actions";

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
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));
vi.mock("@/lib/email", () => ({
  sendTeamTransferEmail: async () => ({ success: true }),
  sendEmail: vi.fn(async () => ({ success: true })),
}));
vi.mock("@/lib/launch-gate", () => ({ isPreLaunchEligible: async () => true }));
vi.mock("@/lib/analytics-server", () => ({ trackServerEvent: vi.fn() }));
vi.mock("@/lib/s3", () => ({
  getPresignedUploadUrl: vi.fn(),
  getR2PublicUrl: vi.fn(),
}));

const adminUrl = process.env.JOGABOLA_TEST_DATABASE_URL;
const enabled =
  adminUrl &&
  ["localhost", "127.0.0.1", "[::1]", "postgres"].includes(
    new URL(adminUrl).hostname,
  );

describe.skipIf(!enabled)("profile, roster and ownership (PostgreSQL)", () => {
  const name = `jogabola_profile_${randomUUID().replaceAll("-", "")}`;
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

  async function createTeam(slug: string) {
    const [team] = await state.db
      .insert(schema.teams)
      .values({ slug, name: slug, ownerId: "owner" })
      .returning();
    await state.db.insert(schema.teamStaff).values({
      teamId: team.id,
      userId: "staff",
      title: "coach",
      permissions: ["payments.manage"],
      createdBy: "owner",
    });
    return team.id;
  }
  const settings = {
    handle: "test-player",
    isPublic: true,
    city: "Porto",
    instagram: "",
    showVerifiedHistory: true,
    openToTeams: false,
  };
  const adult = {
    name: "Tomás Lima",
    birthDate: "1997-08-03",
    phone: "911111111",
    preferredFoot: "left" as const,
    shirtNumber: 11,
    nationality: "PT",
  };

  it("persists an assessment and shares only public fields until the page is hidden", async () => {
    state.actor = "player";
    expect(await updateUserProfile(adult)).toMatchObject({ success: true });
    const skills = {
      primaryPosition: "MID",
      defense: 7,
      finishing: 8,
      passing: 9,
      pace: 8,
      technique: 9,
      physical: 8,
    };
    expect(await saveSelfAssessment(skills)).toMatchObject({ success: true });
    expect(await getMyRating()).toMatchObject(skills);
    expect(
      await savePublicProfile({ ...settings, isPublic: false }),
    ).toMatchObject({ success: true });
    expect(await getPublicPlayerProfile(settings.handle, "owner")).toBeNull();
    expect(
      await getPublicPlayerProfile(settings.handle, "player"),
    ).toMatchObject({ isOwner: true, isPublished: false });
    expect(await savePublicProfile(settings)).toMatchObject({ success: true });
    const published = await getPublicPlayerProfile(settings.handle, null);
    expect(published).toMatchObject({
      name: adult.name,
      shirtNumber: 11,
      nationality: "pt",
      preferredFoot: "left",
      rating: skills,
      isPublished: true,
    });
    for (const field of [adult.phone, adult.birthDate, "player@example.test"]) {
      expect(JSON.stringify(published)).not.toContain(field);
    }
    expect(await hidePublicProfile({})).toMatchObject({ success: true });
    expect(await getPublicPlayerProfile(settings.handle, null)).toBeNull();
  });

  it("requires a complete birth date and never restores old consent after an eligibility change", async () => {
    state.actor = "private";
    const page = { ...settings, handle: "private-player" };
    await state.db.insert(schema.profile).values({
      userId: "private",
      role: "athlete",
      name: "Test",
      customFields: { birthYear: 1997 },
    });
    expect(await savePublicProfile(page)).toMatchObject({
      success: false,
      error: { code: "BIRTH_DATE_REQUIRED" },
    });
    expect(await updateUserProfile(adult)).toMatchObject({ success: true });
    expect(await savePublicProfile(page)).toMatchObject({ success: true });
    const birthDate = `${new Date().getUTCFullYear() - 10}-01-01`;
    await Promise.all([
      updateUserProfile({ ...adult, birthDate }),
      savePublicProfile(page),
    ]);
    expect(await getPublicPlayerProfile(page.handle, null)).toBeNull();
    expect(await savePublicProfile(page)).toMatchObject({
      success: false,
      error: { code: "UNDERAGE" },
    });
    expect(await updateUserProfile(adult)).toMatchObject({ success: true });
    expect(await getPublicPlayerProfile(page.handle, null)).toBeNull();
    expect(await getPublicPlayerProfile(page.handle, "private")).toMatchObject({
      isPublished: false,
    });
  });

  it("keeps the invitation link available when email delivery throws", async () => {
    state.actor = "owner";
    const teamId = await createTeam("invitation-delivery");
    vi.mocked(sendEmail).mockRejectedValueOnce(new Error("Mail unavailable"));

    const result = await addPlayerToRoster({
      teamId,
      name: "New player",
      email: "invited@example.test",
    });

    expect(result).toMatchObject({
      success: true,
      data: {
        path: expect.stringMatching(/^\/team-invitations\/[A-Za-z0-9_-]{43}$/u),
        emailSent: false,
      },
    });
    expect(
      await state.db.query.teamMembershipInvitations.findFirst({
        where: eq(schema.teamMembershipInvitations.teamId, teamId),
      }),
    ).toMatchObject({ email: "invited@example.test", acceptedAt: null });
  });

  it("reserves the last place exactly once across self-enrolment and an invitation", async () => {
    state.actor = "owner";
    const teamId = await createTeam("capacity");
    await client`insert into players (id,display_name,team_id) select 'guest-'||n,'Guest '||n,${teamId} from generate_series(1,24) n`;
    const join = { teamId, isAthlete: true };
    const results = await Promise.all([
      setMyAthleteStatus(join),
      addPlayerToRoster({
        teamId,
        name: "New player",
        email: "guest@example.test",
      }),
    ]);
    expect(results.filter(result => result.success)).toHaveLength(1);
    expect(results).toContainEqual({
      success: false,
      error: { code: "PLAYER_LIMIT_REACHED" },
    });
    state.actor = "staff";
    expect(await setMyAthleteStatus(join)).toEqual({
      success: false,
      error: { code: "PLAYER_LIMIT_REACHED" },
    });
    await client`delete from players where id='guest-1'`;
    expect(await setMyAthleteStatus(join)).toMatchObject({ success: true });
    expect(await setMyAthleteStatus(join)).toMatchObject({ success: true });
    const [match] = await state.db
      .insert(schema.matchSessions)
      .values({
        teamId,
        title: "Match",
        location: "Pitch",
        startsAt: new Date("2020-06-01"),
      })
      .returning();
    await state.db.insert(schema.attendance).values({
      matchSessionId: match.id,
      playerId: "staff",
      status: "confirmed",
    });
    expect(
      await setMyAthleteStatus({ teamId, isAthlete: false }),
    ).toMatchObject({ success: true });
    expect(await getVerifiedHistory("staff")).toContainEqual(
      expect.objectContaining({ teamId, matches: 1 }),
    );
    const audit =
      await client`select type from team_staff_events where team_id=${teamId} and actor_user_id='staff' order by id`;
    expect(audit.map(row => row.type)).toEqual([
      "athlete_opt_in",
      "athlete_opt_out",
    ]);
    expect(
      await state.db.query.teamStaff.findFirst({
        where: eq(schema.teamStaff.teamId, teamId),
      }),
    ).toMatchObject({ userId: "staff" });
  });

  // Wait for PostgreSQL to confirm the action is queued behind this change,
  // then commit. No timing assumptions about which request reaches a lock first.
  async function whileTeamChanges<T>(
    teamId: number,
    change: (tx: postgres.TransactionSql) => Promise<unknown>,
    write: () => Promise<T>,
  ) {
    let pending: Promise<T> | undefined;
    await client.begin(async tx => {
      await tx`select id from teams where id=${teamId} for no key update`;
      await change(tx);
      pending = write();
      await vi.waitFor(
        async () => {
          const rows = await tx`select 1 from pg_stat_activity
          where datname = current_database() and pg_backend_pid() = any(pg_blocking_pids(pid))`;
          expect(rows.length).toBeGreaterThan(0);
        },
        { timeout: 3000, interval: 20 },
      );
    });
    if (!pending) throw new Error("Missing concurrent action");
    return pending;
  }

  it("blocks removal of an athlete who just became the owner", async () => {
    const teamId = await createTeam("new-owner");
    await state.db
      .insert(schema.teamMembers)
      .values({ teamId, playerId: "player" });
    await client`update team_staff set permissions=array['roster.manage'] where team_id=${teamId}`;
    state.actor = "staff";
    const result = await whileTeamChanges(
      teamId,
      tx => tx`update teams set owner_id='player' where id=${teamId}`,
      () => removePlayerFromRoster({ teamId, playerId: "player" }),
    );
    expect(result).toEqual({
      success: false,
      error: { code: "CANNOT_MODIFY_OWNER" },
    });
    expect(
      await client`select id from team_members where team_id=${teamId} and player_id='player'`,
    ).toHaveLength(1);
  });

  it("does not promote someone who left the roster during the request", async () => {
    const teamId = await createTeam("left");
    await state.db
      .insert(schema.teamMembers)
      .values({ teamId, playerId: "player" });
    state.actor = "owner";
    const result = await whileTeamChanges(
      teamId,
      tx =>
        tx`delete from team_members where team_id=${teamId} and player_id='player'`,
      () =>
        promoteToStaff({
          teamId,
          userId: "player",
          title: "coach",
          permissions: [],
        }),
    );
    expect(result).toEqual({
      success: false,
      error: { code: "NOT_AN_ATHLETE" },
    });
  });

  it.each([
    "join",
    "payment",
  ] as const)("rechecks staff access after revocation during %s", async kind => {
    const teamId = await createTeam(`revocation-${kind}`);
    state.actor = "staff";
    const result = await whileTeamChanges(
      teamId,
      tx => tx`delete from team_staff where team_id=${teamId}`,
      async () => {
        if (kind === "join")
          return setMyAthleteStatus({ teamId, isAthlete: true });
        return upsertTeamPaymentSettings({
          teamId,
          mbwayEnabled: true,
          mbwayPhone: "911111111",
        });
      },
    );
    expect(result).toEqual({ success: false, error: { code: "FORBIDDEN" } });
    expect(
      await client`select id from team_members where team_id=${teamId}`,
    ).toHaveLength(0);
    expect(
      await client`select id from team_payment_settings where team_id=${teamId}`,
    ).toHaveLength(0);
  });

  it("does not overwrite a transfer's payout protection with a pre-transfer staff request", async () => {
    const teamId = await createTeam("payment-lock");
    await state.db
      .insert(schema.teamPaymentSettings)
      .values({ teamId, mbwayEnabled: true });
    state.actor = "staff";
    const result = await whileTeamChanges(
      teamId,
      async tx => {
        await tx`update teams set owner_id='player' where id=${teamId}`;
        await tx`update team_payment_settings set payout_reconfigure_required_at=now(),mbway_enabled=false where team_id=${teamId}`;
      },
      () =>
        upsertTeamPaymentSettings({
          teamId,
          mbwayEnabled: true,
          mbwayPhone: "911111111",
        }),
    );
    expect(result).toEqual({
      success: false,
      error: { code: "PAYOUT_RECONFIGURE_REQUIRED" },
    });
    expect(
      await state.db.query.teamPaymentSettings.findFirst({
        where: eq(schema.teamPaymentSettings.teamId, teamId),
      }),
    ).toMatchObject({
      payoutReconfigureRequiredAt: expect.any(Date),
      mbwayEnabled: false,
    });
  });

  async function associateTeam(teamId: number) {
    const [club] = await state.db
      .insert(schema.clubs)
      .values({ name: `Club ${teamId}`, ownerId: "owner", createdBy: "owner" })
      .returning();
    await state.db
      .insert(schema.clubMembers)
      .values({ clubId: club.id, userId: "owner", role: "admin" });
    await state.db
      .update(schema.teams)
      .set({ clubId: club.id })
      .where(eq(schema.teams.id, teamId));
    return club.id;
  }

  it("never adds a club member for a promotion that lost the race", async () => {
    state.actor = "owner";
    const teamId = await createTeam("staff-replay");
    const clubId = await associateTeam(teamId);
    await state.db
      .insert(schema.teamMembers)
      .values({ teamId, playerId: "player" });
    const promote = () =>
      promoteToStaff({
        teamId,
        userId: "player",
        title: "coach",
        permissions: ["fixtures.manage"],
      });
    const result = await whileTeamChanges(
      teamId,
      tx => tx`
      insert into team_staff (team_id, user_id, title, permissions, created_by)
      values (${teamId}, 'player', 'coach', array['events.manage'], 'owner')`,
      promote,
    );
    expect(result.success).toBe(true);
    expect((await promote()).success).toBe(true);
    expect(
      await client`select permissions from team_staff where team_id=${teamId} and user_id='player'`,
    ).toEqual([{ permissions: ["events.manage"] }]);
    expect(
      await client`select 1 from club_members where club_id=${clubId} and user_id='player'`,
    ).toHaveLength(0);
    expect(
      await client`select 1 from team_staff_events where team_id=${teamId}`,
    ).toHaveLength(0);
  });

  it("grants membership and records a fixture promotion exactly once", async () => {
    state.actor = "owner";
    const teamId = await createTeam("staff-grant");
    const clubId = await associateTeam(teamId);
    await state.db
      .insert(schema.teamMembers)
      .values({ teamId, playerId: "player" });
    const promote = () =>
      promoteToStaff({
        teamId,
        userId: "player",
        title: "coach",
        permissions: ["fixtures.manage"],
      });
    const results = await Promise.all([promote(), promote()]);
    expect(results.every(result => result.success)).toBe(true);
    expect(
      await client`select role from club_members where club_id=${clubId} and user_id='player'`,
    ).toEqual([{ role: "member" }]);
    expect(
      await client`select type, payload from team_staff_events where team_id=${teamId}`,
    ).toEqual([
      {
        type: "promoted",
        payload: expect.objectContaining({ clubMembershipAdded: true }),
      },
    ]);
  });

  it("serializes reactivation against changes to the last free account slot", async () => {
    state.actor = "private";
    const archived = await state.db
      .insert(schema.teams)
      .values(
        ["first", "second", "third", "fourth"].map((slug, index) => ({
          slug: `quota-${slug}`,
          name: `quota-${slug}`,
          ownerId: state.actor,
          archivedAt: index < 2 ? null : new Date(),
        })),
      )
      .returning();
    const results = await Promise.all(
      archived
        .slice(2)
        .map(team =>
          reactivateTeam(state.db, state.actor, { teamId: team.id }),
        ),
    );
    expect(results.filter(result => result.success)).toHaveLength(1);
    expect(results).toContainEqual({
      success: false,
      error: { code: "TEAM_LIMIT_REACHED" },
    });
    expect(await getUserPlanTier({})).toMatchObject({
      data: { teamCount: 3, canCreateTeam: false },
    });
  });

  it("keeps the team and its history in the club without transferring club access", async () => {
    state.actor = "owner";
    const slug = "club-handover";
    const teamId = await createTeam(slug);
    const page = {
      teamId,
      mode: "publish",
      revision: 0,
      page: initialPage("Published"),
    };
    expect(await saveTeamPage(page)).toEqual({ revision: 1 });
    expect(
      await saveTeamPage({
        ...page,
        mode: "save",
        revision: 1,
        page: initialPage("Private draft"),
      }),
    ).toEqual({ revision: 2 });
    await state.db
      .insert(schema.teamMembers)
      .values({ teamId, playerId: "player" });
    const [event] =
      await client`insert into match_sessions (team_id,title,location,starts_at,capacity)
      values (${teamId},'Practice','Field',now() - interval '1 month',10) returning id`;
    const created = await createClubWithTeam(state.db, "owner", {
      teamId,
      name: "Club handover",
    });
    if (!created.success) throw new Error(created.error.code);
    const clubId = created.data.club.id;
    expect((await publishedTeam(slug))?.page.bio).toBe("Published");
    const request = await requestOwnershipTransfer({
      teamId,
      toUserId: "player",
      confirmTeamName: "club-handover",
    });
    if (!request.success) throw new Error(request.error.code);
    state.actor = "player";
    expect(
      await acceptOwnershipTransferById({
        transferId: request.data.transferId,
      }),
    ).toMatchObject({ success: true });
    expect(
      await client`select owner_id,club_id from teams where id=${teamId}`,
    ).toEqual([{ owner_id: "player", club_id: clubId }]);
    expect(
      await client`select user_id, role from club_members where club_id=${clubId}`,
    ).toEqual([{ user_id: "owner", role: "admin" }]);
    expect(
      await client`select id from match_sessions where team_id=${teamId}`,
    ).toEqual([{ id: event.id }]);
    expect(
      await listVisibleClubTeams(state.db, "player", { clubId }),
    ).toMatchObject({ success: true, data: [] });
    expect(
      await listVisibleClubTeams(state.db, "owner", { clubId }),
    ).toMatchObject({
      success: true,
      data: [
        { id: teamId, name: "club-handover", access: false, logoUrl: null },
      ],
    });
    state.actor = "owner";
    expect(await saveTeamPage({ ...page, revision: 2 })).toHaveProperty(
      "error",
    );
    expect((await publishedTeam(slug))?.page.bio).toBe("Published");
    expect((await archiveClub(state.db, "player", { clubId })).success).toBe(
      false,
    );
    expect((await archiveClub(state.db, "owner", { clubId })).success).toBe(
      true,
    );
    expect(await publishedTeam(slug)).toBeNull();
    state.actor = "player";
    expect(await saveTeamPage({ ...page, revision: 2 })).toHaveProperty(
      "error",
    );
    const callup = await createMatchSessionsWithPayout(state.db, {
      userId: state.actor,
      defaultTeamName: slug,
      checkCapacity: async () => true,
      input: {
        teamId,
        requestId: randomUUID(),
        type: "game",
        title: "Friendly",
        location: "Field",
        startDate: new Date("2031-02-11T19:00:00Z"),
      },
    });
    expect(callup.success).toBe(true);
    expect((await reactivateClub(state.db, "owner", { clubId })).success).toBe(
      true,
    );
    expect((await publishedTeam(slug))?.page.bio).toBe("Published");
    expect(
      await state.db.query.teamPages.findFirst({
        where: eq(schema.teamPages.teamId, teamId),
      }),
    ).toMatchObject({ revision: 2, draft: { bio: "Private draft" } });
  });

  it("counts only owned teams and shares the last slot with transfer acceptance", async () => {
    state.actor = "owner";
    const teamId = await createTeam("last-slot");
    for (const id of [
      teamId,
      await createTeam("other-one"),
      await createTeam("other-two"),
    ]) {
      await state.db
        .insert(schema.teamMembers)
        .values({ teamId: id, playerId: "captain" });
    }
    const request = await requestOwnershipTransfer({
      teamId,
      toUserId: "captain",
      confirmTeamName: "last-slot",
    });
    if (!request.success) throw new Error(request.error.code);
    state.actor = "captain";
    expect(await getUserPlanTier({})).toMatchObject({
      success: true,
      data: { teamCount: 0, canCreateTeam: true },
    });
    for (const slug of ["first-owned", "second-owned"]) {
      expect(await createOwnedTeam({ slug, name: slug })).toMatchObject({
        success: true,
      });
    }
    const results = await Promise.all([
      createOwnedTeam({ slug: "third-owned", name: "Third owned" }),
      acceptOwnershipTransferById({ transferId: request.data.transferId }),
    ]);
    expect(results.filter(result => result.success)).toHaveLength(1);
    expect(results).toContainEqual({
      success: false,
      error: { code: expect.stringMatching(/^(TEAM|PLAN)_LIMIT_REACHED$/) },
    });
    expect(await getUserPlanTier({})).toMatchObject({
      success: true,
      data: { teamCount: 3, canCreateTeam: false },
    });
  });

  it.each([
    false,
    true,
  ])("requires the new owner's payment details after transfer (previous settings %s)", async existing => {
    state.actor = "owner";
    const slug = existing ? "with-settings" : "no-settings";
    const teamId = await createTeam(slug);
    await state.db
      .insert(schema.teamMembers)
      .values({ teamId, playerId: "recipient" });
    if (existing)
      await state.db.insert(schema.teamPaymentSettings).values({
        teamId,
        cashEnabled: false,
        mbwayEnabled: true,
        mbwayPhone: "911111111",
      });
    const request = await requestOwnershipTransfer({
      teamId,
      toUserId: "recipient",
      confirmTeamName: slug,
    });
    expect(request).toMatchObject({ success: true });
    if (!request.success) throw new Error(request.error.code);
    const input = { transferId: request.data.transferId };
    state.actor = "staff";
    expect(await acceptOwnershipTransferById(input)).toMatchObject({
      success: false,
    });
    state.actor = "recipient";
    expect(await acceptOwnershipTransferById(input)).toMatchObject({
      success: true,
    });
    expect(await acceptOwnershipTransferById(input)).toMatchObject({
      success: true,
      data: { teamId },
    });
    const accepted =
      await client`select id from team_staff_events where team_id=${teamId} and type='ownership_transfer_accepted'`;
    expect(accepted).toHaveLength(1);
    const where = eq(schema.teamPaymentSettings.teamId, teamId);
    expect(
      await state.db.query.teamPaymentSettings.findFirst({ where }),
    ).toMatchObject({
      payoutReconfigureRequiredAt: expect.any(Date),
      mbwayEnabled: false,
      transferEnabled: false,
      stripeEnabled: false,
      cashEnabled: !existing,
    });
    const data = {
      teamId,
      stripeEnabled: false,
      transferEnabled: false,
      cashEnabled: !existing,
      mbwayEnabled: true,
      mbwayPhone: "912345678",
      mbwayName: "New owner",
    };
    for (const [userId, code] of [
      ["staff", "PAYOUT_RECONFIGURE_REQUIRED"],
      ["owner", "FORBIDDEN"],
    ]) {
      state.actor = userId;
      expect(await upsertTeamPaymentSettings(data)).toMatchObject({
        success: false,
        error: { code },
      });
    }
    state.actor = "recipient";
    expect(await upsertTeamPaymentSettings(data)).toMatchObject({
      success: true,
    });
    expect(
      await state.db.query.teamPaymentSettings.findFirst({ where }),
    ).toMatchObject({
      mbwayEnabled: true,
      mbwayPhone: data.mbwayPhone,
      payoutReconfigureRequiredAt: null,
    });
  });

  it("projects only the signed-in person's current links, without inferring access or tenure", async () => {
    const actor = "journey-viewer";
    await state.db.insert(schema.user).values({
      id: actor,
      name: actor,
      email: "journey@example.test",
      role: "athlete",
    });
    const [own, shared, hidden] = await state.db
      .insert(schema.teams)
      .values([
        { slug: "journey-owned", name: "Owned", ownerId: actor },
        { slug: "journey-shared", name: "Shared", ownerId: "staff" },
        { slug: "journey-hidden", name: "Hidden", ownerId: "staff" },
        {
          slug: "journey-archived",
          name: "Archived",
          ownerId: actor,
          archivedAt: new Date(),
        },
      ])
      .returning();
    await state.db
      .insert(schema.teamMembers)
      .values({ teamId: shared.id, playerId: actor });
    await state.db.insert(schema.teamStaff).values({
      teamId: shared.id,
      userId: actor,
      title: "coach",
      permissions: ["events.manage"],
    });
    const [managed, owned, privateClub] = await state.db
      .insert(schema.clubs)
      .values([
        { name: "Admin", ownerId: "staff" },
        { name: "Owner", ownerId: actor },
        { name: "Private club", ownerId: "staff" },
      ])
      .returning();
    await state.db.insert(schema.clubMembers).values([
      { clubId: managed.id, userId: actor, role: "admin" },
      { clubId: owned.id, userId: actor, role: "admin" },
    ]);
    await state.db
      .update(schema.teams)
      .set({ clubId: privateClub.id })
      .where(eq(schema.teams.id, shared.id));
    await state.db
      .insert(schema.playerCareerEntries)
      .values({ userId: actor, teamName: "My declaration", startYear: 2020 });
    const previous = state.actor;
    state.actor = actor;
    try {
      const me = await getMyJourney();
      expect(me?.data.teams).toEqual([
        { id: own.id, name: "Owned", owner: true, athlete: false, staff: null },
        {
          id: shared.id,
          name: "Shared",
          owner: false,
          athlete: true,
          staff: "coach",
        },
      ]);
      expect(me?.data.clubs).toEqual([
        { id: managed.id, name: "Admin", role: "admin", owner: false },
        { id: owned.id, name: "Owner", role: "admin", owner: true },
      ]);
      expect(me?.data.career).toEqual([
        { teamName: "My declaration", startYear: 2020, endYear: null },
      ]);
      expect(me?.data.assessments).toEqual([]);
      expect(JSON.stringify(me)).not.toMatch(
        /events.manage|example.test|Private club|Hidden|Archived/,
      );
      await state.db
        .delete(schema.teamStaff)
        .where(eq(schema.teamStaff.userId, actor));
      await state.db
        .delete(schema.teamMembers)
        .where(eq(schema.teamMembers.playerId, actor));
      await state.db
        .delete(schema.clubMembers)
        .where(eq(schema.clubMembers.clubId, managed.id));
      await state.db
        .update(schema.clubs)
        .set({ archivedAt: new Date() })
        .where(eq(schema.clubs.id, owned.id));
      const after = await getMyJourney();
      expect(after?.data.teams?.map(t => t.id)).toEqual([own.id]);
      expect(after?.data.clubs).toEqual([]);
      state.actor = "staff";
      const other = await getMyJourney();
      expect(other?.data.career).toEqual([]);
      expect(other?.data.teams?.some(t => t.id === hidden.id)).toBe(true);
    } finally {
      state.actor = previous;
    }
  });

  it("only counts personal confirmed rows on past, non-cancelled call-ups without returning private event data", async () => {
    const actor = "journey-history";
    await state.db
      .insert(schema.user)
      .values({ id: actor, name: actor, email: "past@example.test" });
    const [team] = await state.db
      .insert(schema.teams)
      .values({
        name: "Former team",
        slug: "journey-old",
        ownerId: "staff",
        archivedAt: new Date(),
      })
      .returning();
    const previous = state.actor;
    const past = new Date("2021-08-03T18:00:00Z");
    const rows = [
      ["scheduled", "confirmed", past, "game"],
      ["completed", "confirmed", past, "training"],
      ["confirmed", "confirmed", past, null],
      ["cancelled", "confirmed", past, "challenge"],
      ["canceled", "confirmed", past, "game"],
      ["scheduled", "reserve", past, "game"],
      ["scheduled", "cancelled", past, "game"],
      ["scheduled", "confirmed", new Date("2099-01-01"), "training"],
      ["scheduled", "confirmed", new Date("2019-01-02"), "challenge"],
    ] as const;
    for (const [status, response, startsAt, eventType] of rows) {
      const [event] = await state.db
        .insert(schema.matchSessions)
        .values({
          teamId: team.id,
          startsAt,
          status,
          eventType,
          title: "Secret title",
          location: "Secret field",
        })
        .returning();
      await state.db.insert(schema.attendance).values([
        { matchSessionId: event.id, playerId: actor, status: response },
        { matchSessionId: event.id, playerId: "staff", status: "confirmed" },
      ]);
    }
    state.actor = actor;
    try {
      const me = await getMyJourney();
      expect(me?.data.confirmations).toEqual([
        { year: 2021, total: 3, games: 1, training: 1, challenges: 0 },
        { year: 2019, total: 1, games: 0, training: 0, challenges: 1 },
      ]);
      expect(me?.data.teams).toEqual([]);
      expect(JSON.stringify(me)).not.toMatch(
        /Former team|Secret|staff|example.test/,
      );
    } finally {
      state.actor = previous;
    }
  });
});
