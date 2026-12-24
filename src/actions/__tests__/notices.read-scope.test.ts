import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  can: vi.fn(),
  canViewTeam: vi.fn(),
  getAuthUser: vi.fn(),
  userBelongsToTeamRoster: vi.fn(),
  matchSessionFindFirst: vi.fn(),
  selectResults: [] as unknown[][],
}));

vi.mock("@/db/client", () => {
  const makeSelectChain = () => {
    const chain = {
      from: vi.fn(() => chain),
      leftJoin: vi.fn(() => chain),
      where: vi.fn(() => ({
        orderBy: vi.fn(async () => mocks.selectResults.shift() ?? []),
      })),
    };
    return chain;
  };
  return {
    db: {
      select: vi.fn(() => makeSelectChain()),
      query: {
        matchSessions: { findFirst: mocks.matchSessionFindFirst },
        attendance: { findFirst: async () => undefined },
        eventNotices: { findFirst: vi.fn() },
      },
    },
  };
});
vi.mock("@/lib/action-helpers", () => ({ getAuthUser: mocks.getAuthUser }));
vi.mock("@/lib/team-authz", () => ({
  can: mocks.can,
  canViewTeam: mocks.canViewTeam,
  isTeamArchived: vi.fn(async () => false),
}));
vi.mock("@/lib/event-roster-access", () => ({
  userBelongsToTeamRoster: mocks.userBelongsToTeamRoster,
}));
vi.mock("@/lib/reservation-access", () => ({
  findGuestReservation: async () => null,
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { getEventNotices } = await import("@/actions/notices.actions");

beforeEach(() => {
  vi.clearAllMocks();
  mocks.selectResults.length = 0;
  mocks.getAuthUser.mockResolvedValue(null);
  mocks.canViewTeam.mockResolvedValue(false);
  mocks.userBelongsToTeamRoster.mockResolvedValue(false);
});

describe("getEventNotices rosterOnly scope (QA-048)", () => {
  it("requires the private link to read notices without a session", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({
      teamId: 5,
      rosterOnly: false,
      shareToken: "1b41562d-5e31-4c12-8085-88685ea43503",
    });
    mocks.selectResults.push([
      {
        id: 1,
        message: "Trazer coletes",
        type: "info",
        createdAt: new Date(),
        author: { name: "Mister", image: null },
      },
    ]);

    await expect(getEventNotices(11)).resolves.toEqual({
      success: false,
      error: "EVENT_NOT_FOUND",
    });
    const res = await getEventNotices(
      11,
      "1b41562d-5e31-4c12-8085-88685ea43503",
    );

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(1);
    }
  });

  it("blocks anonymous and non-member access for rosterOnly events", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({
      teamId: 5,
      rosterOnly: true,
    });

    await expect(getEventNotices(12)).resolves.toEqual({
      success: false,
      error: "EVENT_NOT_FOUND",
    });

    mocks.getAuthUser.mockResolvedValue({
      id: "outsider",
      name: "Outsider",
      email: "outsider@example.com",
      teamId: null,
    });
    await expect(getEventNotices(12)).resolves.toEqual({
      success: false,
      error: "EVENT_NOT_FOUND",
    });
  });

  it("allows team members to read notices on rosterOnly events", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({
      teamId: 5,
      rosterOnly: true,
    });
    mocks.getAuthUser.mockResolvedValue({
      id: "member-1",
      name: "Member",
      email: "member@example.com",
      teamId: 5,
    });
    mocks.canViewTeam.mockResolvedValue(true);
    mocks.selectResults.push([]);

    const res = await getEventNotices(12);

    expect(res).toEqual({ success: true, data: [] });
  });
});
