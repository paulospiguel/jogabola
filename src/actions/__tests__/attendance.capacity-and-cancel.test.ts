import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attendance, fines, matchReservations } from "@/db/schema";

type Op = { kind: string; table: unknown; values?: unknown; set?: unknown };

const mocks = vi.hoisted(() => {
  const ops: Op[] = [];
  const selectQueue: unknown[][] = [];
  const deleteReturningQueue: unknown[][] = [];
  const insertReturningQueue: unknown[][] = [];

  const matchSessionFindFirst = vi.fn();
  const attendanceFindFirst = vi.fn();
  const teamFindFirst = vi.fn();

  function makeSelectChain(selection?: unknown) {
    const chain: unknown = new Proxy(
      {},
      {
        get(_target, prop) {
          if (prop === "then") {
            return (
              resolve: (v: unknown) => unknown,
              reject: (e: unknown) => unknown,
            ) =>
              Promise.resolve(selectQueue.shift() ?? []).then(resolve, reject);
          }
          if (prop === "for") {
            return (mode: string) => {
              if (mode === "no key update") return Promise.resolve([]);
              if (selection === undefined)
                return matchSessionFindFirst().then((event: unknown) =>
                  event ? [event] : [],
                );
              return chain;
            };
          }
          return () => chain;
        },
      },
    );
    return chain;
  }

  const tx = {
    query: {
      matchSessions: { findFirst: matchSessionFindFirst },
      teams: { findFirst: teamFindFirst },
      attendance: { findFirst: attendanceFindFirst },
    },
    select: vi.fn(makeSelectChain),
    insert: vi.fn((table: unknown) => ({
      values: vi.fn((val: unknown) => {
        ops.push({ kind: "insert", table, values: val });
        const ret = insertReturningQueue.shift() ?? [{ id: 100 }];
        return {
          onConflictDoUpdate: vi.fn((cfg: { set?: unknown }) => {
            ops.push({ kind: "upsert", table, values: val, set: cfg.set });
            return {
              returning: vi.fn(async () => ret),
            };
          }),
          returning: vi.fn(async () => ret),
        };
      }),
    })),
    delete: vi.fn((table: unknown) => ({
      where: vi.fn(() => ({
        returning: vi.fn(async () => {
          const rows = deleteReturningQueue.shift() ?? [];
          ops.push({ kind: "delete", table });
          return rows;
        }),
      })),
    })),
    update: vi.fn((table: unknown) => ({
      set: vi.fn((setVal: unknown) => ({
        where: vi.fn(async () => {
          ops.push({ kind: "update", table, set: setVal });
        }),
      })),
    })),
  };

  return {
    ops,
    selectQueue,
    deleteReturningQueue,
    insertReturningQueue,
    tx,
    getSession: vi.fn(),
    matchSessionFindFirst,
    attendanceFindFirst,
    teamFindFirst,
    canViewTeam: vi.fn(),
    recordAttendanceResponse: vi.fn(),
    promoteEventWaitlist: vi.fn(),
    isTeamArchived: vi.fn().mockResolvedValue(false),
    userBelongsToTeamRoster: vi.fn().mockResolvedValue(true),
    hasPendingFines: vi.fn().mockResolvedValue(false),
    trackServerEvent: vi.fn(),
    revalidatePath: vi.fn(),
  };
});

vi.mock("@/db/client", () => ({
  db: {
    query: {
      matchSessions: { findFirst: mocks.matchSessionFindFirst },
    },
    transaction: vi.fn(async (fn: (tx: typeof mocks.tx) => unknown) =>
      fn(mocks.tx),
    ),
  },
}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/team-authz", () => ({
  can: vi.fn(),
  canViewTeam: mocks.canViewTeam,
  isTeamArchived: mocks.isTeamArchived,
}));
vi.mock("@/lib/event-roster-access", () => ({
  userBelongsToTeamRoster: mocks.userBelongsToTeamRoster,
}));
vi.mock("@/db/queries/attendance-responses", () => ({
  recordAttendanceResponse: mocks.recordAttendanceResponse,
}));
vi.mock("@/db/queries/event-waitlist", () => ({
  promoteEventWaitlist: mocks.promoteEventWaitlist,
  getWaitlistPosition: vi.fn().mockResolvedValue(1),
}));
vi.mock("@/lib/fines", () => ({ hasPendingFines: mocks.hasPendingFines }));
vi.mock("@/lib/analytics-server", () => ({
  trackServerEvent: mocks.trackServerEvent,
}));

const { cancelUserAttendance, confirmUserAttendance } = await import(
  "@/actions/attendance.actions"
);

const now = new Date("2026-12-11T10:00:00.000Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  vi.clearAllMocks();
  mocks.ops.length = 0;
  mocks.selectQueue.length = 0;
  mocks.deleteReturningQueue.length = 0;
  mocks.insertReturningQueue.length = 0;
  mocks.isTeamArchived.mockResolvedValue(false);
  mocks.hasPendingFines.mockResolvedValue(false);
  mocks.attendanceFindFirst.mockResolvedValue(null);
  mocks.teamFindFirst.mockResolvedValue({ cancellationFineCents: 0 });
  mocks.canViewTeam.mockResolvedValue(true);
  mocks.recordAttendanceResponse.mockResolvedValue({ id: 1, recorded: true });
  mocks.getSession.mockResolvedValue({
    session: {},
    user: { id: "player-1", name: "Jogador", email: "player@example.com" },
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("confirmUserAttendance server-side capacity (QA-034)", () => {
  it("rejects confirmation once the event has ended", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({
      teamId: 5,
      status: "scheduled",
      rosterOnly: false,
      rosterPriorityHours: 0,
      startsAt: new Date(now.getTime() - 3 * 60 * 60 * 1000),
      endsAt: new Date(now.getTime() - 60 * 60 * 1000),
      capacity: 14,
    });

    const res = await confirmUserAttendance(99);

    expect(res).toEqual({ success: false, error: "EVENT_ENDED" });
    expect(mocks.ops.some(op => op.kind === "upsert")).toBe(false);
  });

  it("assigns reserve status when confirmed count reaches capacity", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({
      teamId: 5,
      status: "scheduled",
      rosterOnly: false,
      rosterPriorityHours: 0,
      startsAt: new Date("2026-12-12T18:00:00.000Z"),
      capacity: 14,
    });
    // 1. locked matchSessions row
    // 2. existingSelf attendance check
    // 3. confirmed count excluding player-1
    mocks.selectQueue.push([{ id: 99, capacity: 14 }], [], [{ value: 14 }]);
    mocks.insertReturningQueue.push([{ id: 10 }], [{ id: 77 }]);

    const res = await confirmUserAttendance(99);

    expect(res).toEqual({
      success: true,
      reservationId: 77,
      status: "reserve",
      waitlistPosition: 1,
    });
    const attendanceUpsert = mocks.ops.find(
      op => op.kind === "upsert" && op.table === attendance,
    );
    expect(attendanceUpsert?.values).toMatchObject({ status: "reserve" });
    const reservationUpsert = mocks.ops.find(
      op => op.kind === "upsert" && op.table === matchReservations,
    );
    expect(reservationUpsert?.values).toMatchObject({
      status: "reserved_unpaid",
    });
    expect(reservationUpsert?.set).toMatchObject({
      status: "reserved_unpaid",
    });
  });

  it("keeps confirmed status idempotently when player is already confirmed even at full capacity", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({
      teamId: 5,
      status: "scheduled",
      rosterOnly: false,
      rosterPriorityHours: 0,
      startsAt: new Date("2026-12-12T18:00:00.000Z"),
      capacity: 14,
    });
    // 1. locked matchSessions row
    // 2. existingSelf already confirmed
    mocks.selectQueue.push(
      [{ id: 99, capacity: 14 }],
      [{ status: "confirmed" }],
    );
    mocks.attendanceFindFirst.mockResolvedValue({ status: "confirmed" });
    mocks.recordAttendanceResponse.mockResolvedValueOnce({
      id: 1,
      recorded: false,
    });
    mocks.insertReturningQueue.push([{ id: 10 }], [{ id: 77 }]);

    const res = await confirmUserAttendance(99);

    expect(res).toEqual({
      success: true,
      reservationId: 77,
      status: "confirmed",
      waitlistPosition: null,
    });
    expect(mocks.trackServerEvent).not.toHaveBeenCalled();
  });

  it("falls back to DEFAULT_EVENT_CAPACITY (14) when capacity is null or 0", async () => {
    mocks.matchSessionFindFirst.mockResolvedValue({
      teamId: 5,
      status: "scheduled",
      rosterOnly: false,
      rosterPriorityHours: 0,
      startsAt: new Date("2026-12-12T18:00:00.000Z"),
      capacity: null,
    });
    mocks.selectQueue.push([{ id: 99, capacity: null }], [], [{ value: 14 }]);
    mocks.insertReturningQueue.push([{ id: 10 }], [{ id: 77 }]);

    const res = await confirmUserAttendance(99);

    expect(res).toEqual({
      success: true,
      reservationId: 77,
      status: "reserve",
      waitlistPosition: 1,
    });
  });
});

describe("cancelUserAttendance idempotency and reservation release (QA-044)", () => {
  it.each([
    null,
    new Date(now.getTime() - 1),
  ])("protects the attendance and reservation after the event (end %s)", async endsAt => {
    mocks.tx.query.matchSessions.findFirst.mockResolvedValue({
      teamId: 5,
      startsAt: new Date(now.getTime() - 3600000),
      endsAt,
      priceCents: 800,
    });
    expect(await cancelUserAttendance(99)).toEqual({
      success: false,
      error: "EVENT_ENDED",
    });
    expect(mocks.ops).toEqual([]);
  });

  it("creates at most one fine on double cancellation and releases unpaid reservation", async () => {
    const lateEvent = {
      teamId: 5,
      startsAt: new Date(now.getTime() + 5 * 60 * 60 * 1000),
      priceCents: 800,
      currency: "EUR",
    };

    // First call: confirmed attendance exists, no prior fine, unpaid reservation
    mocks.tx.query.matchSessions.findFirst.mockResolvedValue(lateEvent);
    mocks.teamFindFirst.mockResolvedValue({ cancellationFineCents: 800 });
    mocks.deleteReturningQueue.push([{ id: 10, status: "confirmed" }]);
    mocks.selectQueue.push(
      [], // existingFine
      [{ id: 77 }], // matchReservations
      [{ id: 90, status: "pending" }], // existingPayment (not settled/review)
    );

    const first = await cancelUserAttendance(99);
    expect(mocks.isTeamArchived).toHaveBeenCalledWith(5, mocks.tx);
    expect(first).toEqual({ success: true });
    expect(
      mocks.ops.filter(op => op.kind === "insert" && op.table === fines),
    ).toHaveLength(1);
    const fineOp = mocks.ops.find(
      op => op.kind === "insert" && op.table === fines,
    );
    expect(fineOp?.values).toMatchObject({
      playerId: "player-1",
      matchSessionId: 99,
      amountCents: 800,
      currency: "EUR",
      reason: "late_cancellation",
      teamPolicyApplied: true,
    });
    const reservationCancel = mocks.ops.find(
      op => op.kind === "update" && op.table === matchReservations,
    );
    expect(reservationCancel?.set).toMatchObject({
      status: "cancelled",
      guestAccessToken: null,
    });

    // Second call (double click / retry): delete returns empty -> no second fine, no analytics
    mocks.ops.length = 0;
    mocks.deleteReturningQueue.push([]);

    const second = await cancelUserAttendance(99);
    expect(second).toEqual({ success: true });
    expect(
      mocks.ops.filter(op => op.kind === "insert" && op.table === fines),
    ).toHaveLength(0);
    expect(mocks.trackServerEvent).toHaveBeenCalledTimes(1);
    expect(mocks.promoteEventWaitlist).toHaveBeenCalledTimes(1);
  });

  it("does not create a fine on a free event even when the team opted in", async () => {
    mocks.tx.query.matchSessions.findFirst.mockResolvedValue({
      teamId: 5,
      startsAt: new Date(now.getTime() + 5 * 60 * 60 * 1000),
      priceCents: 0,
      currency: "EUR",
    });
    mocks.teamFindFirst.mockResolvedValue({ cancellationFineCents: 500 });
    mocks.deleteReturningQueue.push([
      { status: "confirmed", guestEmail: null },
    ]);
    expect(await cancelUserAttendance(99)).toEqual({ success: true });
    expect(
      mocks.ops.filter(op => op.kind === "insert" && op.table === fines),
    ).toHaveLength(0);
  });

  it("checks fines only in the team of the requested event", async () => {
    mocks.tx.query.matchSessions.findFirst.mockResolvedValue({
      teamId: 5,
      startsAt: new Date(now.getTime() + 5 * 60 * 60 * 1000),
      status: "scheduled",
      priceCents: 500,
    });
    mocks.hasPendingFines.mockResolvedValueOnce(true);
    expect(await confirmUserAttendance(99)).toEqual({
      success: false,
      error: "EVENT_HAS_FINES",
    });
    expect(mocks.hasPendingFines).toHaveBeenCalledWith("player-1", 5, mocks.tx);
  });

  it("does not create a fine when user never confirmed", async () => {
    mocks.tx.query.matchSessions.findFirst.mockResolvedValue({
      teamId: 5,
      startsAt: new Date(now.getTime() + 2 * 60 * 60 * 1000),
      priceCents: 500,
      currency: "EUR",
    });
    mocks.deleteReturningQueue.push([]);

    const res = await cancelUserAttendance(99);

    expect(res).toEqual({ success: true });
    expect(
      mocks.ops.filter(op => op.kind === "insert" && op.table === fines),
    ).toHaveLength(0);
  });

  it("does not create a fine when cancelling from reserve", async () => {
    mocks.tx.query.matchSessions.findFirst.mockResolvedValue({
      teamId: 5,
      startsAt: new Date(now.getTime() + 2 * 60 * 60 * 1000),
      priceCents: 500,
      currency: "EUR",
    });
    mocks.deleteReturningQueue.push([{ id: 10, status: "reserve" }]);
    mocks.selectQueue.push([{ id: 77 }], []);

    const res = await cancelUserAttendance(99);

    expect(res).toEqual({ success: true });
    expect(
      mocks.ops.filter(op => op.kind === "insert" && op.table === fines),
    ).toHaveLength(0);
    expect(
      mocks.ops.find(
        op => op.kind === "update" && op.table === matchReservations,
      )?.set,
    ).toMatchObject({ status: "cancelled", guestAccessToken: null });
  });

  it("preserves reservation when payment is already settled or under review", async () => {
    mocks.tx.query.matchSessions.findFirst.mockResolvedValue({
      teamId: 5,
      startsAt: new Date(now.getTime() + 72 * 60 * 60 * 1000),
      priceCents: 500,
      currency: "EUR",
    });
    mocks.deleteReturningQueue.push([{ id: 10, status: "confirmed" }]);
    mocks.selectQueue.push([{ id: 77 }], [{ id: 90, status: "approved" }]);

    const res = await cancelUserAttendance(99);

    expect(res).toEqual({ success: true });
    expect(
      mocks.ops.filter(
        op => op.kind === "update" && op.table === matchReservations,
      ),
    ).toHaveLength(0);
  });
});
