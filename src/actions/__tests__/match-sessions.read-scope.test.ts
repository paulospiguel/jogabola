import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  can: vi.fn(),
  canViewTeam: vi.fn(),
  getAuthUser: vi.fn(),
  listMyTeamSummaries: vi.fn(),
  queryEventByIdOrSlug: vi.fn(),
  queryEvents: vi.fn(),
  userBelongsToTeamRoster: vi.fn(),
  matchSessionFindFirst: vi.fn(),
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
          limit: vi.fn(() => result),
          orderBy: vi.fn(async () => mocks.selectResults.shift() ?? []),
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
        attendance: { findFirst: async () => undefined },
        teams: { findFirst: async () => ({ cancellationFineCents: 0 }) },
      },
    },
  };
});
vi.mock("@/db/queries/events", () => ({
  queryEventByIdOrSlug: mocks.queryEventByIdOrSlug,
  queryEvents: mocks.queryEvents,
}));
vi.mock("@/db/queries/match-sessions", () => ({
  createMatchSessionsWithPayout: vi.fn(),
  updateMatchSessionWithPayout: vi.fn(),
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/action-helpers", () => ({
  withAuthAction: vi.fn(),
  getAuthUser: mocks.getAuthUser,
}));
vi.mock("@/lib/team-authz", () => ({
  can: mocks.can,
  canViewTeam: mocks.canViewTeam,
  isTeamArchived: vi.fn(async () => false),
}));
vi.mock("@/lib/team-summaries", () => ({
  listMyTeamSummaries: mocks.listMyTeamSummaries,
}));
vi.mock("@/lib/reservation-access", () => ({
  findGuestReservation: async () => null,
}));
vi.mock("@/lib/event-roster-access", () => ({
  userBelongsToTeamRoster: mocks.userBelongsToTeamRoster,
}));
vi.mock("@/lib/analytics-server", () => ({ trackServerEvent: vi.fn() }));
vi.mock("@/lib/plan-usage", () => ({
  hasEventCapacity: vi.fn(async () => true),
}));

const { checkEventDeletable, getCalendarEvents, getEvent, getEvents } =
  await import("@/actions/match-sessions.actions");

const baseEvent = {
  id: 11,
  slug: "jogo-11",
  shareToken: "e90f5fa0-7c03-4c63-bb37-aa685acb6197",
  teamId: 5,
  title: "Jogo 11",
  location: "Campo A",
  startsAt: new Date("2026-12-20T19:00:00Z"),
  endsAt: null,
  capacity: 16,
  priceCents: 500,
  currency: "EUR",
  paymentRequired: true,
  paymentDeadlineHours: null,
  rosterOnly: false,
  rosterPriorityHours: 0,
  status: "scheduled",
  recurrence: "once",
  recurrenceGroupId: null,
  transferRequiresProof: true,
  createdAt: new Date("2026-12-01T10:00:00Z"),
  updatedAt: new Date("2026-12-01T10:00:00Z"),
};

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
  mocks.can.mockResolvedValue(true);
  mocks.userBelongsToTeamRoster.mockResolvedValue(false);
  mocks.listMyTeamSummaries.mockResolvedValue([]);
});

describe("match-sessions read scope (QA-001 / QA-048)", () => {
  it("blocks anonymous getCalendarEvents", async () => {
    mocks.getAuthUser.mockResolvedValue(null);

    const res = await getCalendarEvents(new Date(), new Date());

    expect(res).toEqual({ success: false, error: { code: "UNAUTHORIZED" } });
  });

  it("blocks cross-team getCalendarEvents", async () => {
    mocks.canViewTeam.mockResolvedValue(false);

    const res = await getCalendarEvents(new Date(), new Date(), 99);

    expect(res).toEqual({
      success: false,
      error: { code: "TEAM_NOT_FOUND" },
    });
    expect(mocks.canViewTeam).toHaveBeenCalledWith("user-1", 99);
  });

  it("returns empty array for getCalendarEvents when user has no resolved team", async () => {
    mocks.getAuthUser.mockResolvedValue({
      id: "user-1",
      name: "User 1",
      email: "user1@example.com",
      teamId: null,
    });
    mocks.listMyTeamSummaries.mockResolvedValue([]);

    const res = await getCalendarEvents(new Date(), new Date());

    expect(res).toEqual({ success: true, data: [] });
    expect(mocks.canViewTeam).not.toHaveBeenCalled();
  });

  it("blocks anonymous getEvents", async () => {
    mocks.getAuthUser.mockResolvedValue(null);

    const res = await getEvents({ teamId: 5 });

    expect(res).toEqual({ success: false, error: { code: "UNAUTHORIZED" } });
    expect(mocks.queryEvents).not.toHaveBeenCalled();
  });

  it("blocks cross-team getEvents", async () => {
    mocks.canViewTeam.mockResolvedValue(false);

    const res = await getEvents({ teamId: 99 });

    expect(res).toEqual({
      success: false,
      error: { code: "TEAM_NOT_FOUND" },
    });
    expect(mocks.canViewTeam).toHaveBeenCalledWith("user-1", 99);
    expect(mocks.queryEvents).not.toHaveBeenCalled();
  });

  it("returns authorized team events from getEvents", async () => {
    mocks.queryEvents.mockResolvedValue([baseEvent]);

    const res = await getEvents({ teamId: 5 });

    expect(res.success).toBe(true);
    expect(mocks.queryEvents).toHaveBeenCalledWith({
      limit: 10,
      upcomingOnly: true,
      teamId: 5,
    });
  });

  it("keeps the agenda scoped and maps actual confirmations", async () => {
    mocks.queryEvents.mockResolvedValue([{ ...baseEvent, confirmedCount: 8 }]);
    const res = await getEvents({ teamId: 5, agenda: true, limit: 50 });
    expect(mocks.queryEvents).toHaveBeenCalledWith(
      expect.objectContaining({ teamId: 5, agenda: true }),
    );
    expect(res.success && res.data[0]?.currentParticipants).toBe("8");
  });
  it("refuses another team's agenda before counting attendance", async () => {
    mocks.canViewTeam.mockResolvedValue(false);
    expect((await getEvents({ teamId: 99, agenda: true })).success).toBe(false);
    expect(mocks.queryEvents).not.toHaveBeenCalled();
  });
  it("blocks checkEventDeletable without events.manage", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({ id: 11, teamId: 5 });
    mocks.can.mockResolvedValue(false);

    const res = await checkEventDeletable(11);

    expect(res).toEqual({ success: false, error: { code: "FORBIDDEN" } });
    expect(mocks.can).toHaveBeenCalledWith("user-1", 5, "events.manage");
  });

  it("allows checkEventDeletable with events.manage", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({ id: 11, teamId: 5 });
    mocks.selectResults.push([{ status: "paid", amountCents: 500 }]);

    const res = await checkEventDeletable(11);

    expect(res).toEqual({ success: true, data: { hasPayments: true } });
  });

  it("requires the share key for an anonymous guest", async () => {
    mocks.getAuthUser.mockResolvedValue(null);
    mocks.queryEventByIdOrSlug.mockResolvedValue(baseEvent);

    await expect(getEvent(11)).resolves.toEqual({
      success: false,
      error: { code: "EVENT_NOT_FOUND" },
    });
    const result = await getEvent(baseEvent.shareToken);
    expect(result.success).toBe(true);
  });

  it("hides rosterOnly getEvent from anonymous and non-member users", async () => {
    mocks.queryEventByIdOrSlug.mockResolvedValue({
      ...baseEvent,
      rosterOnly: true,
    });

    mocks.getAuthUser.mockResolvedValue(null);
    await expect(getEvent(11)).resolves.toEqual({
      success: false,
      error: { code: "EVENT_NOT_FOUND" },
    });

    mocks.getAuthUser.mockResolvedValue({
      id: "outsider",
      name: "Outsider",
      email: "outsider@example.com",
      teamId: null,
    });
    mocks.canViewTeam.mockResolvedValue(false);
    mocks.userBelongsToTeamRoster.mockResolvedValue(false);
    await expect(getEvent(11)).resolves.toEqual({
      success: false,
      error: { code: "EVENT_NOT_FOUND" },
    });
  });

  it("allows rosterOnly getEvent for team members", async () => {
    mocks.queryEventByIdOrSlug.mockResolvedValue({
      ...baseEvent,
      rosterOnly: true,
    });
    mocks.canViewTeam.mockResolvedValue(true);

    const res = await getEvent(11);

    expect(res.success).toBe(true);
  });
});
