import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  createMatchSessionsWithPayout: vi.fn(),
  updateMatchSessionWithPayout: vi.fn(),
  trackServerEvent: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/db/client", () => ({ db: {} }));
vi.mock("@/db/queries/match-sessions", () => ({
  createMatchSessionsWithPayout: mocks.createMatchSessionsWithPayout,
  updateMatchSessionWithPayout: mocks.updateMatchSessionWithPayout,
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) => (key: string) =>
    `${namespace}.${key}`,
}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/analytics-server", () => ({
  trackServerEvent: mocks.trackServerEvent,
}));
vi.mock("@/lib/plan-usage", () => ({
  hasEventCapacity: vi.fn(async () => true),
}));

const mod = await import("@/actions/match-sessions.actions");
const { createEvent, updateEvent } = mod;

const startDate = new Date(Date.now() + 86400000);

const fakeEventRow = {
  id: 1,
  shareToken: "1065668a-77c1-4c8c-ba66-c08067a152a5",
  slug: "jogo",
  teamId: 5,
  title: "Jogo",
  location: "Campo",
  startsAt: startDate,
  endsAt: null,
  capacity: null,
  priceCents: 0,
  currency: "EUR",
  paymentRequired: false,
  paymentDeadlineHours: null,
  rosterOnly: false,
  rosterPriorityHours: 0,
  status: "scheduled",
  recurrence: "once",
  recurrenceGroupId: null,
  transferRequiresProof: true,
  createdAt: startDate,
  updatedAt: startDate,
};

const input = {
  title: "Jogo",
  type: "game" as const,
  location: "Campo",
  startDate,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getSession.mockResolvedValue({
    session: {},
    user: { id: "user-1", name: "User", email: "user@example.com", teamId: 5 },
  });
});

describe("createEvent action boundary", () => {
  it("returns UNAUTHORIZED when unauthenticated", async () => {
    mocks.getSession.mockResolvedValue(null);

    const result = await createEvent(input);

    expect(result).toEqual({ success: false, error: { code: "UNAUTHORIZED" } });
    expect(mocks.createMatchSessionsWithPayout).not.toHaveBeenCalled();
  });

  it("delegates to createMatchSessionsWithPayout, tracks analytics, and revalidates", async () => {
    mocks.createMatchSessionsWithPayout.mockResolvedValue({
      success: true,
      data: { event: fakeEventRow, events: [fakeEventRow] },
    });

    const result = await createEvent(input);

    expect(result.success).toBe(true);
    expect(mocks.createMatchSessionsWithPayout).toHaveBeenCalledWith(
      {},
      {
        userId: "user-1",
        preferredTeamId: null,
        defaultTeamName: "arenaCreateTeam.defaultTeamName",
        input,
        checkCapacity: expect.any(Function),
      },
    );
    expect(mocks.trackServerEvent).toHaveBeenCalledWith(
      "user-1",
      "event_created",
      expect.objectContaining({ event_id: 1, occurrence_count: 1 }),
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/arena/events");
    expect(mocks.revalidatePath).toHaveBeenCalledWith(
      `/event/${fakeEventRow.shareToken}`,
    );
  });

  it("rejects malformed or incomplete creation before writing", async () => {
    for (const invalid of [
      { title: " " },
      { location: "" },
      { type: "unknown" },
      { priceCents: -30 },
      { maxParticipants: "14x" },
      { teamId: 0 },
      { requestId: "invalid" },
      { recurrenceFrequency: "weekly" },
      { startDate: new Date("invalid") },
      { endDate: startDate },
      { timeZone: "Unknown/Place" },
    ]) {
      expect(
        (await createEvent({ ...input, ...invalid } as typeof input)).success,
      ).toBe(false);
    }
    expect(mocks.createMatchSessionsWithPayout).not.toHaveBeenCalled();
  });

  it("does not repeat analytics for a replay", async () => {
    mocks.createMatchSessionsWithPayout.mockResolvedValue({
      success: true,
      data: { event: fakeEventRow, events: [fakeEventRow], replayed: true },
    });
    expect((await createEvent(input)).success).toBe(true);
    expect(mocks.trackServerEvent).not.toHaveBeenCalled();
  });

  it("propagates domain errors without tracking or revalidating", async () => {
    mocks.createMatchSessionsWithPayout.mockResolvedValue({
      success: false,
      error: { code: "PAYOUT_RECONFIGURE_REQUIRED" },
    });

    const result = await createEvent(input);

    expect(result).toEqual({
      success: false,
      error: { code: "PAYOUT_RECONFIGURE_REQUIRED" },
    });
    expect(mocks.trackServerEvent).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("updateEvent action boundary", () => {
  it("returns UNAUTHORIZED when unauthenticated", async () => {
    mocks.getSession.mockResolvedValue(null);

    const result = await updateEvent(1, { title: "Novo" });

    expect(result).toEqual({ success: false, error: { code: "UNAUTHORIZED" } });
    expect(mocks.updateMatchSessionWithPayout).not.toHaveBeenCalled();
  });

  it("delegates to updateMatchSessionWithPayout and revalidates", async () => {
    mocks.updateMatchSessionWithPayout.mockResolvedValue({
      success: true,
      data: fakeEventRow,
    });

    const result = await updateEvent(1, { title: "Novo" });

    expect(result.success).toBe(true);
    expect(mocks.updateMatchSessionWithPayout).toHaveBeenCalledWith(
      {},
      { userId: "user-1", eventId: 1, input: { title: "Novo" } },
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/arena/events");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/arena/events/1");
  });
});

describe("match-sessions.actions exports", () => {
  it("no longer exposes the unauthenticated create actions", () => {
    expect("createMatchSession" in mod).toBe(false);
    expect("createMatchReservation" in mod).toBe(false);
  });
});
