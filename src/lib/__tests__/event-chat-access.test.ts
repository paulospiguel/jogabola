import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  matchSessionFindFirst: vi.fn(),
  can: vi.fn(),
  selectLimit: vi.fn(),
}));

vi.mock("@/db/client", () => ({
  db: {
    query: {
      matchSessions: { findFirst: mocks.matchSessionFindFirst },
    },
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          limit: mocks.selectLimit,
        })),
      })),
    })),
  },
}));

vi.mock("@/lib/team-authz", () => ({
  can: mocks.can,
}));

const { canParticipateInChat } = await import("@/lib/event-chat-access");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("canParticipateInChat", () => {
  it("returns false when the event does not exist", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue(undefined);

    await expect(canParticipateInChat(99, "user-1")).resolves.toBe(false);
    expect(mocks.can).not.toHaveBeenCalled();
  });

  it("allows team owner or staff with events.manage", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({ teamId: 7 });
    mocks.can.mockResolvedValue(true);

    await expect(canParticipateInChat(12, "staff-1")).resolves.toBe(true);
    expect(mocks.can).toHaveBeenCalledWith("staff-1", 7, "events.manage");
    expect(mocks.selectLimit).not.toHaveBeenCalled();
  });

  it("allows confirmed athlete on a free event", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({ teamId: 7 });
    mocks.can.mockResolvedValue(false);
    mocks.selectLimit.mockResolvedValue([{ id: 101 }]);

    await expect(canParticipateInChat(12, "athlete-1")).resolves.toBe(true);
  });

  it("allows confirmed athlete on a paid event even without any payment record", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({
      teamId: 7,
      paymentRequired: true,
    });
    mocks.can.mockResolvedValue(false);
    mocks.selectLimit.mockResolvedValue([{ id: 102 }]);

    await expect(canParticipateInChat(12, "athlete-2")).resolves.toBe(true);
  });

  it("denies athlete who is reserve, pending, or not confirmed", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({ teamId: 7 });
    mocks.can.mockResolvedValue(false);
    mocks.selectLimit.mockResolvedValue([]);

    await expect(canParticipateInChat(12, "reserve-1")).resolves.toBe(false);
  });
});
