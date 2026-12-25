import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  type ClubLifecycleDb,
  getClubLifecycleStatus,
} from "@/db/queries/club-lifecycle";

function createFakeDb(options: {
  membershipRole: "admin" | "member" | null;
  ownerId: string;
  callerIsOwner?: boolean;
}) {
  const selectQueue: unknown[][] = [
    options.membershipRole ? [{ role: options.membershipRole }] : [],
    [
      {
        id: 10,
        name: "Clube Teste",
        ownerId: options.ownerId,
        archivedAt: null,
      },
    ],
    ...(options.callerIsOwner ? [[{ value: 1 }], [{ value: 2 }]] : []),
    [
      {
        id: options.ownerId,
        name: "Dono Clube",
        email: "dono@clube.pt",
        image: null,
      },
    ],
    [],
  ];

  const makeChain = () => {
    const chain = {
      from: vi.fn(() => chain),
      innerJoin: vi.fn(() => chain),
      where: vi.fn(() => {
        const rows = selectQueue.shift() ?? [];
        const resolved = Promise.resolve(rows);
        return Object.assign(resolved, {
          limit: vi.fn(async () => rows),
          orderBy: vi.fn(async () => rows),
        });
      }),
    };
    return chain;
  };

  return {
    select: vi.fn(() => makeChain()),
  } as unknown as ClubLifecycleDb;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getClubLifecycleStatus ownerEmail privacy (QA-013)", () => {
  it("hides owner email from regular club members", async () => {
    const db = createFakeDb({ membershipRole: "member", ownerId: "owner-1" });

    const res = await getClubLifecycleStatus(db, "member-1", { clubId: 10 });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.owner?.name).toBe("Dono Clube");
      expect(res.data.owner?.email).toBeNull();
      expect(res.data.facts).toBeNull();
      expect(res.data.decision).toBeNull();
    }
  });

  it("exposes owner email to club admins", async () => {
    const db = createFakeDb({ membershipRole: "admin", ownerId: "owner-1" });

    const res = await getClubLifecycleStatus(db, "admin-1", { clubId: 10 });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.owner?.email).toBe("dono@clube.pt");
      expect(res.data.facts).toBeNull();
      expect(res.data.decision).toBeNull();
    }
  });

  it("exposes owner email to the club owner", async () => {
    const db = createFakeDb({
      membershipRole: "admin",
      ownerId: "owner-1",
      callerIsOwner: true,
    });

    const res = await getClubLifecycleStatus(db, "owner-1", { clubId: 10 });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.isOwner).toBe(true);
      expect(res.data.owner?.email).toBe("dono@clube.pt");
    }
  });
});
