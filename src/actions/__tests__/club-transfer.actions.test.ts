import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clubAuditEvents,
  clubMembers,
  clubOwnershipTransfers,
  clubs,
  user as userTable,
} from "@/db/schema";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  sendClubTransferEmail: vi.fn(),
  isPreLaunchEligible: vi.fn(),
  results: new Map<unknown, unknown[][]>(),
  inserted: [] as Array<{ table: unknown; values: unknown }>,
  updated: [] as Array<{ table: unknown; values: unknown }>,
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
  insert: (table: unknown) => ({
    values: (values: unknown) => {
      mocks.inserted.push({ table, values });
      return {
        onConflictDoUpdate: () => Promise.resolve([]),
        returning: () => Promise.resolve([{ id: 77 }]),
      };
    },
  }),
  update: (table: unknown) => ({
    set: (values: unknown) => {
      mocks.updated.push({ table, values });
      return {
        where: () => ({
          returning: () => Promise.resolve([{ id: 77 }]),
          // biome-ignore lint/suspicious/noThenProperty: update().where() is awaitable
          then: (resolve: (value: unknown[]) => unknown) =>
            Promise.resolve([]).then(resolve),
        }),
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
vi.mock("@/lib/email", () => ({
  sendClubTransferEmail: mocks.sendClubTransferEmail,
}));
vi.mock("@/lib/launch-gate", () => ({
  isPreLaunchEligible: mocks.isPreLaunchEligible,
}));

const {
  requestClubOwnershipTransfer,
  acceptClubOwnershipTransfer,
  cancelClubOwnershipTransfer,
} = await import("@/actions/club-transfer.actions");

function queue(table: unknown, ...rows: unknown[][]) {
  const current = mocks.results.get(table) ?? [];
  current.push(...rows);
  mocks.results.set(table, current);
}

function signIn(id = "owner-1") {
  mocks.getSession.mockResolvedValue({
    session: {},
    user: {
      id,
      name: "Rui",
      email: `${id}@example.test`,
      emailVerified: true,
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.results.clear();
  mocks.inserted.length = 0;
  mocks.updated.length = 0;
  signIn("owner-1");
  mocks.isPreLaunchEligible.mockResolvedValue(true);
  mocks.sendClubTransferEmail.mockResolvedValue({ success: true });
});

describe("club ownership transfers", () => {
  it("forbids non-owners and rejects club name mismatches", async () => {
    queue(clubs, [
      { id: 5, name: "Clube ABC", ownerId: "other-user", archivedAt: null },
    ]);
    const forbidden = await requestClubOwnershipTransfer({
      clubId: 5,
      confirmClubName: "Clube ABC",
      toEmail: "maria@example.test",
    });
    expect(forbidden).toEqual({ success: false, error: { code: "FORBIDDEN" } });

    queue(clubs, [
      { id: 5, name: "Clube ABC", ownerId: "owner-1", archivedAt: null },
    ]);
    const mismatch = await requestClubOwnershipTransfer({
      clubId: 5,
      confirmClubName: "Errado",
      toEmail: "maria@example.test",
    });
    expect(mismatch).toEqual({
      success: false,
      error: { code: "CLUB_NAME_MISMATCH" },
    });
  });

  it("blocks requesting transfer for an archived club", async () => {
    queue(clubs, [
      {
        id: 5,
        name: "Clube ABC",
        ownerId: "owner-1",
        archivedAt: new Date("2026-01-01"),
      },
    ]);

    const res = await requestClubOwnershipTransfer({
      clubId: 5,
      confirmClubName: "Clube ABC",
      toEmail: "maria@example.test",
    });

    expect(res).toEqual({ success: false, error: { code: "CLUB_ARCHIVED" } });
  });

  it("cancels the request and records audit event if email delivery fails", async () => {
    mocks.sendClubTransferEmail.mockResolvedValue({
      success: false,
      error: new Error("smtp down"),
    });
    queue(
      clubs,
      [{ id: 5, name: "Clube ABC", ownerId: "owner-1", archivedAt: null }],
      [{ ownerId: "owner-1", archivedAt: null }],
    );
    queue(clubOwnershipTransfers, []);

    const res = await requestClubOwnershipTransfer({
      clubId: 5,
      confirmClubName: "Clube ABC",
      toEmail: "maria@example.test",
    });

    expect(res).toEqual({
      success: false,
      error: { code: "EMAIL_SEND_FAILED" },
    });
    expect(
      mocks.updated.some(entry => entry.table === clubOwnershipTransfers),
    ).toBe(true);
    expect(mocks.inserted.some(entry => entry.table === clubAuditEvents)).toBe(
      true,
    );
  });

  it("stores hashed token and accepts transfer in a transaction ensuring admin role", async () => {
    queue(
      clubs,
      [{ id: 5, name: "Clube ABC", ownerId: "owner-1", archivedAt: null }],
      [{ ownerId: "owner-1", archivedAt: null }],
    );
    queue(clubOwnershipTransfers, []);

    const req = await requestClubOwnershipTransfer({
      clubId: 5,
      confirmClubName: "Clube ABC",
      toEmail: "maria@example.test",
    });
    expect(req.success).toBe(true);
    const emailArg = mocks.sendClubTransferEmail.mock.calls[0][1] as {
      token: string;
    };
    const transferInsert = mocks.inserted.find(
      i => i.table === clubOwnershipTransfers,
    )?.values as { tokenHash: string };
    expect(transferInsert.tokenHash).toBe(
      createHash("sha256").update(emailArg.token).digest("hex"),
    );

    // Accept flow as recipient
    mocks.results.clear();
    mocks.inserted.length = 0;
    mocks.updated.length = 0;
    signIn("maria");
    mocks.getSession.mockResolvedValue({
      session: {},
      user: {
        id: "maria",
        name: "Maria",
        email: "maria@example.test",
        emailVerified: true,
      },
    });
    const pendingRow = {
      id: 77,
      clubId: 5,
      fromUserId: "owner-1",
      toUserId: null,
      toEmail: "maria@example.test",
      tokenHash: transferInsert.tokenHash,
      status: "pending",
      expiresAt: new Date(Date.now() + 60_000),
    };
    queue(clubOwnershipTransfers, [pendingRow], [pendingRow]);
    queue(userTable, [
      { id: "maria", email: "maria@example.test", emailVerified: true },
    ]);
    queue(clubs, [{ ownerId: "owner-1", archivedAt: null }]);

    const accepted = await acceptClubOwnershipTransfer({
      token: emailArg.token,
    });

    expect(accepted).toEqual({ success: true, data: { clubId: 5 } });
    expect(mocks.updated.some(u => u.table === clubs)).toBe(true);
    expect(mocks.inserted.some(i => i.table === clubMembers)).toBe(true);
  });

  it("allows owner to cancel a pending club transfer", async () => {
    const pendingRow = {
      id: 77,
      clubId: 5,
      fromUserId: "owner-1",
      toUserId: "maria",
      toEmail: null,
      status: "pending",
      expiresAt: new Date(Date.now() + 60_000),
    };
    queue(clubs, [{ ownerId: "owner-1" }], [{ ownerId: "owner-1" }]);
    queue(clubOwnershipTransfers, [pendingRow]);

    const cancelled = await cancelClubOwnershipTransfer({ clubId: 5 });
    expect(cancelled).toEqual({ success: true, data: { cancelled: true } });
  });
});
