import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  can: vi.fn(),
  canViewTeam: vi.fn(),
  getAuthUser: vi.fn(),
  queryEventByIdOrSlug: vi.fn(),
  userBelongsToTeamRoster: vi.fn(),
  matchSessionFindFirst: vi.fn(),
  attendanceFindFirst: vi.fn(),
  userFindFirst: vi.fn(),
  playersFindFirst: vi.fn(),
  selectResults: [] as unknown[][],
}));

vi.mock("@/db/client", () => {
  const makeSelectChain = () => {
    const chain = {
      from: vi.fn(() => chain),
      innerJoin: vi.fn(() => chain),
      leftJoin: vi.fn(() => chain),
      where: vi.fn(() => {
        const result = Promise.resolve(mocks.selectResults.shift() ?? []);
        return Object.assign(result, {
          orderBy: vi.fn(async () => mocks.selectResults.shift() ?? []),
          limit: vi.fn(async () => mocks.selectResults.shift() ?? []),
        });
      }),
    };
    return chain;
  };
  return {
    db: {
      select: vi.fn(() => makeSelectChain()),
      query: {
        matchSessions: { findFirst: mocks.matchSessionFindFirst },
        attendance: { findFirst: mocks.attendanceFindFirst },
        players: { findFirst: mocks.playersFindFirst },
        teams: { findFirst: vi.fn(async () => ({ ownerId: "owner-1" })) },
      },
    },
  };
});
vi.mock("@/db/queries/events", () => ({
  queryEventByIdOrSlug: mocks.queryEventByIdOrSlug,
}));
vi.mock("@/lib/action-helpers", () => ({
  getAuthUser: mocks.getAuthUser,
  withAuthAction: (_schema: unknown, handler: unknown) => handler,
}));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined }),
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/team-authz", () => ({
  can: mocks.can,
  canViewTeam: mocks.canViewTeam,
  isTeamArchived: vi.fn(async () => false),
}));
vi.mock("@/lib/event-roster-access", () => ({
  userBelongsToTeamRoster: mocks.userBelongsToTeamRoster,
}));
vi.mock("@/lib/fines", () => ({ hasPendingFines: vi.fn(async () => false) }));
vi.mock("@/lib/analytics-server", () => ({ trackServerEvent: vi.fn() }));

const {
  getEventAttendanceWithUsers,
  getEventRoster,
  getPlayerHistory,
  getPublicEventAvailability,
  getUserEventAttendanceStatus,
} = await import("@/actions/attendance.actions");

beforeEach(() => {
  vi.clearAllMocks();
  mocks.selectResults.length = 0;
  mocks.getAuthUser.mockResolvedValue({
    id: "user-1",
    name: "User 1",
    email: "user1@example.com",
    teamId: 5,
  });
  mocks.canViewTeam.mockResolvedValue(true);
  mocks.userBelongsToTeamRoster.mockResolvedValue(false);
});

describe("attendance read scope & public availability (QA-001 / QA-010)", () => {
  it("blocks getEventAttendanceWithUsers for anonymous and cross-team callers", async () => {
    mocks.getAuthUser.mockResolvedValue(null);
    await expect(getEventAttendanceWithUsers(11)).resolves.toEqual({
      success: false,
      error: "UNAUTHORIZED",
    });

    mocks.getAuthUser.mockResolvedValue({
      id: "outsider",
      name: "Outsider",
      email: "outsider@example.com",
      teamId: null,
    });
    mocks.matchSessionFindFirst.mockResolvedValue({ id: 11, teamId: 5 });
    mocks.canViewTeam.mockResolvedValue(false);

    await expect(getEventAttendanceWithUsers(11)).resolves.toEqual({
      success: false,
      error: "FORBIDDEN",
    });
    expect(mocks.canViewTeam).toHaveBeenCalledWith("outsider", 5);
  });

  it("blocks getEventRoster for cross-team callers", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({ id: 11, teamId: 5 });
    mocks.canViewTeam.mockResolvedValue(false);

    const res = await getEventRoster(11);

    expect(res).toEqual({ success: false, error: "FORBIDDEN" });
    expect(mocks.canViewTeam).toHaveBeenCalledWith("user-1", 5);
  });

  it("blocks getPlayerHistory for cross-team callers", async () => {
    mocks.canViewTeam.mockResolvedValue(false);

    const res = await getPlayerHistory("player-2", 99);

    expect(res).toEqual({ success: false, error: "FORBIDDEN" });
    expect(mocks.canViewTeam).toHaveBeenCalledWith("user-1", 99);
  });

  it("scopes getUserEventAttendanceStatus to self or team viewers", async () => {
    mocks.attendanceFindFirst.mockResolvedValue({ status: "confirmed" });
    await expect(getUserEventAttendanceStatus(11, "user-1")).resolves.toBe(
      "confirmed",
    );
    expect(mocks.canViewTeam).not.toHaveBeenCalled();

    mocks.matchSessionFindFirst.mockResolvedValue({ teamId: 5 });
    mocks.canViewTeam.mockResolvedValue(false);
    await expect(
      getUserEventAttendanceStatus(11, "other-player"),
    ).resolves.toBeNull();
  });

  it("returns real confirmedCount without PII from getPublicEventAvailability", async () => {
    mocks.getAuthUser.mockResolvedValue(null);
    mocks.queryEventByIdOrSlug.mockResolvedValue({
      id: 11,
      shareToken: "8367e10f-25f9-4afa-a9c2-095f122b4b22",
      teamId: 5,
      capacity: 16,
      status: "scheduled",
      rosterOnly: false,
    });
    mocks.selectResults.push([
      { status: "confirmed" },
      { status: "confirmed" },
      { status: "reserve" },
    ]);

    await expect(getPublicEventAvailability(11)).resolves.toEqual({
      success: false,
      error: "EVENT_NOT_FOUND",
    });
    const res = await getPublicEventAvailability(
      "8367e10f-25f9-4afa-a9c2-095f122b4b22",
    );

    expect(res).toEqual({
      success: true,
      data: {
        eventId: 11,
        confirmedCount: 2,
        reserveCount: 1,
        pendingCount: 0,
        capacity: 16,
        isFull: false,
        status: "scheduled",
        rosterOnly: false,
      },
    });
    expect(JSON.stringify(res)).not.toContain("@");
  });

  it("hides rosterOnly event availability from non-members", async () => {
    mocks.getAuthUser.mockResolvedValue(null);
    mocks.queryEventByIdOrSlug.mockResolvedValue({
      id: 12,
      teamId: 5,
      capacity: 16,
      status: "scheduled",
      rosterOnly: true,
    });

    await expect(getPublicEventAvailability(12)).resolves.toEqual({
      success: false,
      error: "EVENT_NOT_FOUND",
    });
  });

  it("allows roster members (userBelongsToTeamRoster) to read getEventAttendanceWithUsers and getEventRoster", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({ id: 11, teamId: 5 });
    mocks.canViewTeam.mockResolvedValue(false);
    mocks.userBelongsToTeamRoster.mockResolvedValue(true);

    // For each call: loadEventTeamMembership has 4 queries (teams.findFirst + 3 selects) + main attendance select = 4 selects per call
    mocks.selectResults.push([], [], [], [], [], [], [], []);

    const attendanceRes = await getEventAttendanceWithUsers(11);
    const rosterRes = await getEventRoster(11);

    expect(attendanceRes.success).toBe(true);
    expect(rosterRes.success).toBe(true);
    expect(mocks.userBelongsToTeamRoster).toHaveBeenCalledWith(5, "user-1");
  });
});
