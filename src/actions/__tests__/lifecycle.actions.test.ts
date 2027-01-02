import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clubs,
  fixtures,
  matchSessions,
  payments,
  teams,
  user as userTable,
} from "@/db/schema";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  getTeamAccess: vi.fn(),
  results: new Map<unknown, unknown[][]>(),
  deletedTables: [] as unknown[],
  updatedTables: [] as Array<{ table: unknown; values: unknown }>,
  insertedTables: [] as Array<{ table: unknown; values: unknown }>,
}));

function nextResult(table: unknown): unknown[] {
  const queue = mocks.results.get(table);
  if (!queue || queue.length === 0) return [];
  return queue.shift() ?? [];
}

function makeChain(table: unknown) {
  const chain: Record<string, unknown> = {
    innerJoin: () => chain,
    leftJoin: () => chain,
    where: () => chain,
    orderBy: () => chain,
    limit: () => chain,
    for: () => chain,
    // biome-ignore lint/suspicious/noThenProperty: drizzle queries are thenable
    then: (resolve: (value: unknown[]) => unknown) =>
      Promise.resolve(nextResult(table)).then(resolve),
  };
  return chain;
}

const txMock = {
  select: () => ({
    from: (table: unknown) => makeChain(table),
  }),
  update: (table: unknown) => ({
    set: (values: unknown) => {
      mocks.updatedTables.push({ table, values });
      return { where: () => Promise.resolve([]) };
    },
  }),
  delete: (table: unknown) => {
    mocks.deletedTables.push(table);
    return {
      where: () =>
        Object.assign(Promise.resolve([]), {
          returning: () => Promise.resolve([]),
        }),
    };
  },
  insert: (table: unknown) => ({
    values: (values: unknown) => {
      mocks.insertedTables.push({ table, values });
      return {
        onConflictDoUpdate: () => Promise.resolve([]),
        returning: () => Promise.resolve([{ id: 1 }]),
      };
    },
  }),
};

vi.mock("@/db/client", () => ({
  db: {
    ...txMock,
    transaction: async <T>(fn: (tx: typeof txMock) => Promise<T>) => fn(txMock),
  },
}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/db/queries/team-authz", async importOriginal => {
  const actual =
    await importOriginal<typeof import("@/db/queries/team-authz")>();
  return {
    ...actual,
    getTeamAccessWithDb: mocks.getTeamAccess,
  };
});

const { deleteTeamPermanently, archiveTeam, reactivateTeam } = await import(
  "@/actions/team-lifecycle.actions"
);
const { deleteClubPermanently, archiveClub, reactivateClub } = await import(
  "@/actions/club-lifecycle.actions"
);
const { deleteAccount } = await import("@/actions/account.actions");

function queue(table: unknown, ...rows: unknown[][]) {
  const current = mocks.results.get(table) ?? [];
  current.push(...rows);
  mocks.results.set(table, current);
}

function signIn(id = "owner-1") {
  mocks.getSession.mockResolvedValue({
    session: {},
    user: { id, name: "Rui", email: `${id}@example.test` },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.results.clear();
  mocks.deletedTables.length = 0;
  mocks.updatedTables.length = 0;
  mocks.insertedTables.length = 0;
  signIn("owner-1");
  mocks.getTeamAccess.mockResolvedValue({
    teamExists: true,
    isOwner: true,
    isAthlete: false,
    staff: null,
  });
});

describe("team lifecycle Server Actions", () => {
  it("forbids non-owners from deleting a team permanently", async () => {
    mocks.getTeamAccess.mockResolvedValue({
      teamExists: true,
      isOwner: false,
      isAthlete: true,
      staff: { title: "director", permissions: [] },
    });

    const res = await deleteTeamPermanently({
      teamId: 7,
      confirmName: "Os Craques",
    });

    expect(res).toEqual({ success: false, error: { code: "FORBIDDEN" } });
    expect(mocks.deletedTables).toEqual([]);
  });

  it("refuses hard-delete when team confirmation name does not match", async () => {
    queue(teams, [
      { id: 7, name: "Os Craques", ownerId: "owner-1", archivedAt: null },
    ]);

    const res = await deleteTeamPermanently({
      teamId: 7,
      confirmName: "Outro Nome",
    });

    expect(res).toEqual({
      success: false,
      error: { code: "TEAM_NAME_MISMATCH" },
    });
    expect(mocks.deletedTables).toEqual([]);
  });

  it("refuses hard-delete when competitive fixtures, sessions, or payments exist", async () => {
    queue(teams, [
      { id: 7, name: "Os Craques", ownerId: "owner-1", archivedAt: null },
    ]);
    queue(fixtures, [{ value: 1 }]);
    queue(matchSessions, [{ value: 0 }], [{ value: 0 }]);
    queue(payments, [{ value: 0 }], [{ value: 0 }]);

    const res = await deleteTeamPermanently({
      teamId: 7,
      confirmName: "Os Craques",
    });

    expect(res).toEqual({
      success: false,
      error: { code: "TEAM_HAS_HISTORY" },
    });
    expect(mocks.deletedTables).toEqual([]);
  });

  it("deletes an empty team permanently when name matches", async () => {
    queue(teams, [
      { id: 7, name: "Os Craques", ownerId: "owner-1", archivedAt: null },
    ]);
    queue(fixtures, [{ value: 0 }]);
    queue(matchSessions, [{ value: 0 }], [{ value: 0 }]);
    queue(payments, [{ value: 0 }], [{ value: 0 }]);

    const res = await deleteTeamPermanently({
      teamId: 7,
      confirmName: "Os Craques",
    });

    expect(res).toEqual({ success: true, data: { deletedTeamId: 7 } });
    expect(mocks.deletedTables).toContain(teams);
  });

  it("blocks archiving when future active match sessions exist", async () => {
    queue(teams, [{ id: 7, ownerId: "owner-1", archivedAt: null }]);
    queue(fixtures, [{ value: 0 }]);
    queue(matchSessions, [{ value: 2 }], [{ value: 1 }]);
    queue(payments, [{ value: 0 }], [{ value: 0 }]);

    const res = await archiveTeam({ teamId: 7 });

    expect(res).toEqual({
      success: false,
      error: { code: "TEAM_HAS_FUTURE_EVENTS" },
    });
  });

  it("blocks archiving when pending proof validation payments exist", async () => {
    queue(teams, [{ id: 7, ownerId: "owner-1", archivedAt: null }]);
    queue(fixtures, [{ value: 0 }]);
    queue(matchSessions, [{ value: 2 }], [{ value: 0 }]);
    queue(payments, [{ value: 2 }], [{ value: 1 }]);

    const res = await archiveTeam({ teamId: 7 });

    expect(res).toEqual({
      success: false,
      error: { code: "TEAM_HAS_PENDING_PAYMENTS" },
    });
  });

  it("archives an eligible team and clears session team selection", async () => {
    queue(teams, [{ id: 7, ownerId: "owner-1", archivedAt: null }]);
    queue(fixtures, [{ value: 1 }]);
    queue(matchSessions, [{ value: 3 }], [{ value: 0 }]);
    queue(payments, [{ value: 2 }], [{ value: 0 }]);

    const res = await archiveTeam({ teamId: 7 });

    expect(res.success).toBe(true);
    expect(mocks.updatedTables.some(entry => entry.table === teams)).toBe(true);
  });

  it("blocks team reactivation when active owned teams reached plan limit", async () => {
    queue(
      teams,
      [{ id: 7, ownerId: "owner-1", archivedAt: new Date("2026-01-01") }],
      [{ value: 3 }],
    );
    queue(userTable, [{ planTier: "free" }]);

    const res = await reactivateTeam({ teamId: 7 });

    expect(res).toEqual({
      success: false,
      error: { code: "TEAM_LIMIT_REACHED" },
    });
  });
});

describe("club lifecycle Server Actions", () => {
  it("refuses club hard-delete if fixtures or attached teams exist", async () => {
    queue(clubs, [
      { id: 12, name: "Clube ABC", ownerId: "owner-1", archivedAt: null },
    ]);
    queue(teams, [{ value: 1 }]);
    queue(fixtures, [{ value: 0 }]);

    const res = await deleteClubPermanently({
      clubId: 12,
      confirmName: "Clube ABC",
    });

    expect(res).toEqual({
      success: false,
      error: { code: "CLUB_HAS_HISTORY" },
    });
    expect(mocks.deletedTables).toEqual([]);
  });

  it("deletes an empty club permanently when name matches", async () => {
    queue(clubs, [
      { id: 12, name: "Clube ABC", ownerId: "owner-1", archivedAt: null },
    ]);
    queue(teams, [{ value: 0 }]);
    queue(fixtures, [{ value: 0 }]);

    const res = await deleteClubPermanently({
      clubId: 12,
      confirmName: "Clube ABC",
    });

    expect(res).toEqual({ success: true, data: { deletedClubId: 12 } });
    expect(mocks.deletedTables).toContain(clubs);
  });

  it("archives and reactivates a club only for its club owner", async () => {
    queue(clubs, [{ id: 12, ownerId: "owner-1", archivedAt: null }]);
    const archived = await archiveClub({ clubId: 12 });
    expect(archived.success).toBe(true);

    queue(clubs, [
      {
        id: 12,
        ownerId: "owner-1",
        archivedAt: new Date("2026-01-01"),
      },
    ]);
    const reactivated = await reactivateClub({ clubId: 12 });
    expect(reactivated).toEqual({ success: true, data: { clubId: 12 } });
  });
});

describe("deleteAccount ownership protection", () => {
  it("blocks deleting the user account while they own active teams or clubs", async () => {
    queue(teams, [{ id: 7, name: "Os Craques" }]);
    queue(clubs, []);

    queue(userTable, [
      { id: "owner-1", email: "private@example.test", anonymizedAt: null },
    ]);
    const res = await deleteAccount({});

    expect(res).toEqual({
      success: false,
      error: { code: "ACCOUNT_HAS_ACTIVE_OWNED_SPACES" },
    });
    expect(mocks.deletedTables).toEqual([]);
  });

  it("detaches archived ownership and removes personal data without deleting financial history", async () => {
    queue(teams, []);
    queue(clubs, []);

    queue(userTable, [
      { id: "owner-1", email: "private@example.test", anonymizedAt: null },
    ]);
    const res = await deleteAccount({});

    expect(res).toEqual({ success: true, data: null });
    expect(mocks.updatedTables.map(u => u.table)).toEqual(
      expect.arrayContaining([teams, clubs, userTable]),
    );
    expect(
      mocks.updatedTables.find(update => update.table === userTable)?.values,
    ).toMatchObject({
      email: expect.stringMatching(/@deleted\.invalid$/),
      image: null,
      anonymizedAt: expect.any(Date),
    });
    expect(mocks.deletedTables).not.toContain(userTable);
    expect(mocks.deletedTables).not.toContain(payments);
  });
});
