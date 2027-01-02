import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  attendanceFindFirst: vi.fn(),
  can: vi.fn(),
  canViewTeam: vi.fn(),
  getSession: vi.fn(),
  insert: vi.fn(),
  matchSessionFindFirst: vi.fn(),
  userBelongsToTeamRoster: vi.fn(),
}));

vi.mock("@/db/client", () => {
  const executor = {
    insert: mocks.insert,
    select: () => ({
      from: () => ({
        where: () => ({
          for: async () => [await mocks.matchSessionFindFirst()],
        }),
      }),
    }),
    update: () => ({ set: () => ({ where: async () => [] }) }),
    query: {
      attendance: { findFirst: mocks.attendanceFindFirst },
      matchSessions: { findFirst: mocks.matchSessionFindFirst },
    },
  };
  return {
    db: {
      ...executor,
      transaction: (callback: (tx: typeof executor) => unknown) =>
        callback(executor),
    },
  };
});
vi.mock("@/db/queries/attendance-responses", () => ({
  recordAttendanceResponse: vi
    .fn()
    .mockResolvedValue({ id: 1, recorded: true }),
}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/team-authz", () => ({
  can: mocks.can,
  canViewTeam: mocks.canViewTeam,
  isTeamArchived: vi.fn().mockResolvedValue(false),
}));
vi.mock("@/lib/event-roster-access", () => ({
  userBelongsToTeamRoster: mocks.userBelongsToTeamRoster,
}));
vi.mock("@/lib/fines", () => ({ hasPendingFines: vi.fn() }));
vi.mock("@/lib/analytics-server", () => ({ trackServerEvent: vi.fn() }));

const { isTeamArchived } = await import("@/lib/team-authz");
const { managerBlockParticipant, managerRemoveParticipant, upsertAttendance } =
  await import("@/actions/attendance.actions");

beforeEach(() => {
  vi.clearAllMocks();
  mocks.attendanceFindFirst.mockResolvedValue(null);
  mocks.canViewTeam.mockResolvedValue(true);
  mocks.userBelongsToTeamRoster.mockResolvedValue(true);
});

describe("attendance authorization", () => {
  it("rejects upsertAttendance without a session", async () => {
    mocks.getSession.mockResolvedValue(null);

    const result = await upsertAttendance({
      matchSessionId: 4,
      playerId: "user-1",
      status: "available",
    });

    expect(result).toEqual({
      success: false,
      error: { code: "UNAUTHORIZED" },
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("allows a user to upsert their own attendance", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.matchSessionFindFirst.mockResolvedValue({ teamId: 2 });
    const returning = vi.fn().mockResolvedValue([{ id: 10 }]);
    const onConflictDoUpdate = vi.fn(() => ({ returning }));
    const values = vi.fn(() => ({ onConflictDoUpdate }));
    mocks.insert.mockReturnValue({ values });

    const result = await upsertAttendance({
      matchSessionId: 4,
      playerId: "user-1",
      status: "available",
    });

    expect(result.success).toBe(true);
  });

  it("rejects attendance changes for another player from a non-manager", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.matchSessionFindFirst.mockResolvedValue({ teamId: 2 });
    mocks.can.mockResolvedValue(false);

    const result = await upsertAttendance({
      matchSessionId: 4,
      playerId: "user-2",
      status: "available",
    });

    expect(result).toEqual({
      success: false,
      error: { code: "FORBIDDEN" },
    });
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.can).toHaveBeenCalledWith(
      "user-1",
      2,
      "attendance.manage",
      expect.any(Object),
    );
  });

  it("rejects managerRemoveParticipant for a non-manager", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.matchSessionFindFirst.mockResolvedValue({ teamId: 2 });
    mocks.can.mockResolvedValue(false);

    const result = await managerRemoveParticipant(4, "user-2");

    expect(result.success).toBe(false);
    expect(result.error).toContain("Sem permissão");
    expect(mocks.can).toHaveBeenCalledWith("user-1", 2, "attendance.manage");
  });

  it("rejects managerBlockParticipant for a non-manager", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.matchSessionFindFirst.mockResolvedValue({
      teamId: 2,
      priceCents: 500,
    });
    mocks.can.mockResolvedValue(false);

    const result = await managerBlockParticipant(4, "user-2");

    expect(result.success).toBe(false);
    expect(result.error).toContain("Sem permissão");
    expect(mocks.can).toHaveBeenCalledWith("user-1", 2, "attendance.manage");
  });

  it("blocks upsertAttendance when the team is archived", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.matchSessionFindFirst.mockResolvedValue({ teamId: 2 });
    vi.mocked(isTeamArchived).mockResolvedValueOnce(true);

    const result = await upsertAttendance({
      matchSessionId: 4,
      playerId: "user-1",
      status: "available",
    });

    expect(result).toEqual({
      success: false,
      error: { code: "TEAM_ARCHIVED" },
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("blocks upsertAttendance on cancelled or roster-only events for outsiders", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.can.mockResolvedValue(false);
    mocks.matchSessionFindFirst.mockResolvedValue({
      teamId: 2,
      status: "cancelled",
      rosterOnly: false,
    });

    await expect(
      upsertAttendance({
        matchSessionId: 4,
        playerId: "user-1",
        status: "available",
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "EVENT_CANCELLED" },
    });

    mocks.matchSessionFindFirst.mockResolvedValue({
      teamId: 2,
      status: "scheduled",
      rosterOnly: true,
    });
    mocks.userBelongsToTeamRoster.mockResolvedValue(false);

    await expect(
      upsertAttendance({
        matchSessionId: 4,
        playerId: "user-1",
        status: "available",
      }),
    ).resolves.toEqual({
      success: false,
      error: { code: "EVENT_ROSTER_ONLY" },
    });
  });

  it("blocks non-managers from using upsertAttendance to bypass confirmed cancellation", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.can.mockResolvedValue(false);
    mocks.matchSessionFindFirst.mockResolvedValue({
      teamId: 2,
      status: "scheduled",
      rosterOnly: false,
    });
    mocks.attendanceFindFirst.mockResolvedValue({ status: "confirmed" });

    const result = await upsertAttendance({
      matchSessionId: 4,
      playerId: "user-1",
      status: "unavailable",
    });

    expect(result).toEqual({
      success: false,
      error: { code: "USE_CANCEL_ATTENDANCE" },
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});
