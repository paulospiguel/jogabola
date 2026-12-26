import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const returning = vi.fn();
  const onConflictDoUpdate = vi.fn(() => ({ returning }));
  const values = vi.fn(() => ({ onConflictDoUpdate, returning }));
  const updateWhere = vi.fn().mockResolvedValue(undefined);
  const updateSet = vi.fn(() => ({ where: updateWhere }));

  return {
    attendanceFindMany: vi.fn().mockResolvedValue([]),
    deleteWhere: vi.fn().mockResolvedValue(undefined),
    guestOtpFindFirst: vi.fn(),
    insert: vi.fn(() => ({ values })),
    matchSessionFindFirst: vi.fn(),
    returning,
    sendGuestRsvpOtp: vi.fn(),
    update: vi.fn(() => ({ set: updateSet })),
    updateSet,
    updateWhere,
    userFindFirst: vi.fn(),
    values,
  };
});

vi.mock("@/db/client", () => ({
  db: {
    delete: vi.fn(() => ({ where: mocks.deleteWhere })),
    insert: mocks.insert,
    transaction: vi.fn(async (fn: (tx: unknown) => unknown) =>
      fn({
        delete: vi.fn(() => ({ where: mocks.deleteWhere })),
        insert: mocks.insert,
      }),
    ),
    query: {
      attendance: { findMany: mocks.attendanceFindMany },
      guestEventOtp: { findFirst: mocks.guestOtpFindFirst },
      matchSessions: { findFirst: mocks.matchSessionFindFirst },
      user: { findFirst: mocks.userFindFirst },
    },
    update: mocks.update,
  },
}));
vi.mock("@/lib/email", () => ({
  getEmailDeliveryErrorCode: vi.fn(),
  sendAttendanceConfirmed: vi.fn().mockResolvedValue({ success: true }),
  sendGuestRsvpOtp: mocks.sendGuestRsvpOtp,
}));
vi.mock("@/lib/event-roster-access", () => ({
  emailBelongsToTeamRoster: vi.fn().mockResolvedValue(true),
  normalizeRosterEmail: (email: string) => email.trim().toLowerCase(),
}));
vi.mock("@/lib/fines", () => ({
  hasPendingFines: vi.fn().mockResolvedValue(false),
}));
vi.mock("@/lib/event-capacity", () => ({
  resolveAttendanceStatusForCapacity: vi.fn().mockResolvedValue("confirmed"),
}));
vi.mock("@/lib/analytics-server", () => ({ trackServerEvent: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { requestGuestOTP, verifyGuestOTP } = await import(
  "@/actions/guest-rsvp.actions"
);

const now = new Date("2026-12-11T20:00:00.000Z");
const event = {
  id: 4,
  title: "Treino",
  startsAt: new Date("2026-12-12T20:00:00.000Z"),
  location: "Campo",
  capacity: 14,
  status: "scheduled",
  rosterOnly: false,
  rosterPriorityHours: 0,
  teamId: 2,
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  vi.clearAllMocks();
  mocks.matchSessionFindFirst.mockResolvedValue(event);
  mocks.userFindFirst.mockResolvedValue({
    id: "guest-user",
    email: "guest@example.com",
    name: "Guest",
  });
  mocks.sendGuestRsvpOtp.mockResolvedValue({ success: true });
  process.env.RESEND_API_KEY = "re_test_key";
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete process.env.RESEND_API_KEY;
});

describe("guest OTP crypto & attempts preservation (QA-002c)", () => {
  it.each([
    null,
    new Date(now.getTime() - 1000),
  ])("refuses an expired invitation before sending or reading a code (end %s)", async endsAt => {
    mocks.matchSessionFindFirst.mockResolvedValue({
      ...event,
      startsAt: new Date(now.getTime() - 3600000),
      endsAt,
    });
    const rejected = { success: false, error: "EVENT_ENDED" };
    expect(await requestGuestOTP(4, "Guest", "guest@example.com")).toEqual(
      rejected,
    );
    expect(
      await verifyGuestOTP(4, "guest@example.com", "123456", "Guest"),
    ).toEqual(rejected);
    expect(mocks.guestOtpFindFirst).not.toHaveBeenCalled();
    expect(mocks.sendGuestRsvpOtp).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("generates a 6-digit OTP using node:crypto instead of Math.random", async () => {
    const mathRandomSpy = vi.spyOn(Math, "random");
    mocks.guestOtpFindFirst.mockResolvedValue(undefined);

    const result = await requestGuestOTP(4, "Guest", "guest@example.com");

    expect(result).toEqual({ success: true });
    expect(mathRandomSpy).not.toHaveBeenCalled();
    expect(mocks.values).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "guest@example.com",
        matchSessionId: 4,
        attempts: 0,
        otp: expect.stringMatching(/^\d{6}$/),
      }),
    );
  });

  it("reuses the active guest OTP and preserves attempts when resending after 60s", async () => {
    mocks.guestOtpFindFirst.mockResolvedValue({
      id: 99,
      email: "guest@example.com",
      matchSessionId: 4,
      otp: "654321",
      attempts: 3,
      lockedUntil: null,
      createdAt: new Date(now.getTime() - 61_000),
      expiresAt: new Date(now.getTime() + 5 * 60_000),
    });

    const result = await requestGuestOTP(4, "Guest", "guest@example.com");

    expect(result).toEqual({ success: true });
    expect(mocks.deleteWhere).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.updateSet).toHaveBeenCalledWith({
      createdAt: now,
      expiresAt: new Date(now.getTime() + 10 * 60_000),
    });
    expect(mocks.sendGuestRsvpOtp).toHaveBeenCalledWith(
      "guest@example.com",
      "Guest",
      "654321",
      expect.any(Object),
    );
  });

  it("blocks resend when unexpired OTP already has 5 attempts", async () => {
    mocks.guestOtpFindFirst.mockResolvedValue({
      id: 99,
      email: "guest@example.com",
      matchSessionId: 4,
      otp: "654321",
      attempts: 5,
      lockedUntil: null,
      createdAt: new Date(now.getTime() - 61_000),
      expiresAt: new Date(now.getTime() + 5 * 60_000),
    });

    const result = await requestGuestOTP(4, "Guest", "guest@example.com");

    expect(result).toEqual({ success: false, error: "OTP_LOCKED" });
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.sendGuestRsvpOtp).not.toHaveBeenCalled();
  });

  it("preserves prior attempts if an expired OTP is re-requested within 15 minutes", async () => {
    mocks.guestOtpFindFirst.mockResolvedValue({
      id: 99,
      email: "guest@example.com",
      matchSessionId: 4,
      otp: "654321",
      attempts: 4,
      lockedUntil: null,
      createdAt: new Date(now.getTime() - 11 * 60_000),
      expiresAt: new Date(now.getTime() - 60_000),
    });

    const result = await requestGuestOTP(4, "Guest", "guest@example.com");

    expect(result).toEqual({ success: true });
    expect(mocks.deleteWhere).not.toHaveBeenCalled();
    expect(mocks.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        otp: expect.stringMatching(/^\d{6}$/),
        attempts: 4,
        lockedUntil: null,
        createdAt: now,
        expiresAt: new Date(now.getTime() + 10 * 60_000),
      }),
    );
  });

  it("resets attempts after a 15-minute lockout expires", async () => {
    mocks.guestOtpFindFirst.mockResolvedValue({
      id: 99,
      email: "guest@example.com",
      matchSessionId: 4,
      otp: "654321",
      attempts: 5,
      lockedUntil: new Date(now.getTime() - 1000),
      createdAt: new Date(now.getTime() - 20 * 60_000),
      expiresAt: new Date(now.getTime() - 10 * 60_000),
    });

    const result = await requestGuestOTP(4, "Guest", "guest@example.com");

    expect(result).toEqual({ success: true });
    expect(mocks.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        attempts: 0,
        lockedUntil: null,
      }),
    );
  });

  it("preserves expired record with failed attempts during verifyGuestOTP", async () => {
    mocks.guestOtpFindFirst.mockResolvedValue({
      id: 99,
      email: "guest@example.com",
      matchSessionId: 4,
      otp: "654321",
      attempts: 4,
      lockedUntil: null,
      createdAt: new Date(now.getTime() - 11 * 60_000),
      expiresAt: new Date(now.getTime() - 1000),
    });

    const result = await verifyGuestOTP(
      4,
      "guest@example.com",
      "654321",
      "Guest",
    );

    expect(result).toEqual({
      success: false,
      error: "Código inválido ou expirado",
    });
    expect(mocks.deleteWhere).not.toHaveBeenCalled();
  });
});
