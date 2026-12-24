import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

interface VerificationRow {
  id: string;
  identifier: string;
  value: string;
  expiresAt: Date;
  createdAt: Date | null;
  updatedAt: Date | null;
}

const mocks = vi.hoisted(() => {
  const rows: VerificationRow[] = [];
  const headerMap = new Map<string, string>();
  const sendAuthOtp = vi.fn();

  function matchesCondition(
    row: VerificationRow,
    condition: { type: "eq" | "inArray"; value: unknown },
  ) {
    if (condition.type === "eq") {
      return row.id === condition.value || row.identifier === condition.value;
    }
    const list = condition.value as string[];
    return list.includes(row.identifier);
  }

  return {
    rows,
    headerMap,
    sendAuthOtp,
    reset() {
      rows.length = 0;
      headerMap.clear();
    },
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(
          (condition: { type: "eq" | "inArray"; value: unknown }) => ({
            orderBy: vi.fn(async () =>
              rows
                .filter(row => matchesCondition(row, condition))
                .sort(
                  (a, b) =>
                    (b.updatedAt?.getTime() ?? b.createdAt?.getTime() ?? 0) -
                    (a.updatedAt?.getTime() ?? a.createdAt?.getTime() ?? 0),
                ),
            ),
          }),
        ),
      })),
    })),
    insert: vi.fn(() => ({
      values: vi.fn(async (values: VerificationRow) => {
        rows.push({ ...values });
      }),
    })),
    update: vi.fn(() => ({
      set: vi.fn((patch: Partial<VerificationRow>) => ({
        where: vi.fn(
          async (condition: { type: "eq" | "inArray"; value: unknown }) => {
            for (const row of rows) {
              if (matchesCondition(row, condition)) {
                Object.assign(row, patch);
              }
            }
          },
        ),
      })),
    })),
    delete: vi.fn(() => ({
      where: vi.fn(
        async (condition: { type: "eq" | "inArray"; value: unknown }) => {
          for (let i = rows.length - 1; i >= 0; i--) {
            if (matchesCondition(rows[i], condition)) {
              rows.splice(i, 1);
            }
          }
        },
      ),
    })),
  };
});

vi.mock("drizzle-orm", () => ({
  eq: (_col: unknown, value: unknown) => ({ type: "eq", value }),
  inArray: (_col: unknown, value: unknown[]) => ({ type: "inArray", value }),
  desc: (col: unknown) => col,
  sql: (strings: TemplateStringsArray, ...values: unknown[]) => ({
    strings,
    values,
  }),
}));

vi.mock("@/db/schema", () => ({
  verification: {
    id: "id",
    identifier: "identifier",
    value: "value",
    expiresAt: "expiresAt",
    createdAt: "createdAt",
    updatedAt: "updatedAt",
  },
}));

vi.mock("@/db/client", () => {
  const db = {
    select: mocks.select,
    insert: mocks.insert,
    update: mocks.update,
    delete: mocks.delete,
    execute: vi.fn(async () => []),
    transaction: (run: (tx: unknown) => unknown) => run(db),
  };
  return { db };
});

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => ({
    get: (name: string) => mocks.headerMap.get(name.toLowerCase()) ?? null,
  })),
}));

vi.mock("@/lib/email", () => ({
  getEmailDeliveryErrorCode: vi.fn(() => "EMAIL_SEND_FAILED"),
  sendAuthOtp: mocks.sendAuthOtp,
}));

const { requestAuthSignInOTP } = await import("@/actions/auth-otp.actions");

const baseNow = new Date("2026-12-11T20:00:00.000Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(baseNow);
  vi.clearAllMocks();
  mocks.reset();
  mocks.sendAuthOtp.mockResolvedValue({ success: true });
  process.env.RESEND_API_KEY = "re_test_key";
});

afterEach(() => {
  vi.useRealTimers();
  delete process.env.RESEND_API_KEY;
});

describe("requestAuthSignInOTP (QA-002a)", () => {
  it("rejects an invalid email before touching the database", async () => {
    const result = await requestAuthSignInOTP("not-an-email");

    expect(result.success).toBe(false);
    expect(mocks.select).not.toHaveBeenCalled();
    expect(mocks.sendAuthOtp).not.toHaveBeenCalled();
  });

  it("enforces a 60-second resend cooldown for the same email", async () => {
    const first = await requestAuthSignInOTP("Player@Example.com");
    expect(first).toEqual({ success: true });
    expect(mocks.sendAuthOtp).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(30_000);

    const second = await requestAuthSignInOTP("player@example.com");
    expect(second.success).toBe(false);
    if (!second.success) {
      expect(second.errorCode).toBe("OTP_COOLDOWN");
      expect(second.retryAfterSeconds).toBe(30);
    }
    expect(mocks.sendAuthOtp).toHaveBeenCalledTimes(1);
  });

  it("reuses the active OTP and preserves attempts without resetting to 0", async () => {
    await requestAuthSignInOTP("athlete@example.com");

    const otpRow = mocks.rows.find(
      row => row.identifier === "sign-in-otp-athlete@example.com",
    );
    expect(otpRow).toBeDefined();
    if (!otpRow) throw new Error("Expected OTP row");
    const initialOtp = otpRow.value.split(":")[0];
    expect(initialOtp).toMatch(/^\d{6}$/);

    // Simulate 3 failed verification attempts recorded in Better Auth format
    otpRow.value = `${initialOtp}:3`;

    vi.advanceTimersByTime(61_000);
    const resend = await requestAuthSignInOTP("athlete@example.com");

    expect(resend).toEqual({ success: true });
    expect(mocks.sendAuthOtp).toHaveBeenCalledTimes(2);
    expect(mocks.sendAuthOtp).toHaveBeenLastCalledWith(
      "athlete@example.com",
      initialOtp,
    );

    const updatedOtpRow = mocks.rows.find(
      row => row.identifier === "sign-in-otp-athlete@example.com",
    );
    expect(updatedOtpRow?.value).toBe(`${initialOtp}:3`);
  });

  it("blocks resending when active OTP has exhausted allowed attempts (>= 5)", async () => {
    await requestAuthSignInOTP("locked@example.com");
    const otpRow = mocks.rows.find(
      row => row.identifier === "sign-in-otp-locked@example.com",
    );
    if (!otpRow) throw new Error("Expected OTP row");
    const initialOtp = otpRow.value.split(":")[0];
    otpRow.value = `${initialOtp}:5`;

    vi.advanceTimersByTime(61_000);
    const result = await requestAuthSignInOTP("locked@example.com");

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorCode).toBe("OTP_LOCKED");
      expect(result.retryAfterSeconds).toBeGreaterThan(0);
    }
    expect(mocks.sendAuthOtp).toHaveBeenCalledTimes(1);
  });

  it("enforces max 3 OTP requests per 15-minute window per email and resets after window expires", async () => {
    expect(await requestAuthSignInOTP("flood@example.com")).toEqual({
      success: true,
    });

    vi.advanceTimersByTime(61_000);
    expect(await requestAuthSignInOTP("flood@example.com")).toEqual({
      success: true,
    });

    vi.advanceTimersByTime(61_000);
    expect(await requestAuthSignInOTP("flood@example.com")).toEqual({
      success: true,
    });

    vi.advanceTimersByTime(61_000);
    const fourth = await requestAuthSignInOTP("flood@example.com");
    expect(fourth.success).toBe(false);
    if (!fourth.success) {
      expect(fourth.errorCode).toBe("RATE_LIMITED");
      expect(fourth.retryAfterSeconds).toBeGreaterThan(0);
    }
    expect(mocks.sendAuthOtp).toHaveBeenCalledTimes(3);

    // Advance past the 15-minute window
    vi.advanceTimersByTime(15 * 60_000);
    const afterWindow = await requestAuthSignInOTP("flood@example.com");
    expect(afterWindow).toEqual({ success: true });
    expect(mocks.sendAuthOtp).toHaveBeenCalledTimes(4);
  });

  it("enforces per-IP rate limiting when x-forwarded-for exceeds 10 requests in 15 minutes", async () => {
    mocks.headerMap.set("x-forwarded-for", "203.0.113.42");

    for (let i = 0; i < 10; i++) {
      const res = await requestAuthSignInOTP(`user${i}@example.com`);
      expect(res).toEqual({ success: true });
    }

    const blocked = await requestAuthSignInOTP("user10@example.com");
    expect(blocked.success).toBe(false);
    if (!blocked.success) {
      expect(blocked.errorCode).toBe("RATE_LIMITED");
      expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    }
  });

  it("preserves existing active OTP if email delivery fails during resend", async () => {
    await requestAuthSignInOTP("keep@example.com");
    const otpRow = mocks.rows.find(
      row => row.identifier === "sign-in-otp-keep@example.com",
    );
    if (!otpRow) throw new Error("Expected OTP row");
    const initialOtp = otpRow.value.split(":")[0];
    otpRow.value = `${initialOtp}:2`;

    vi.advanceTimersByTime(61_000);
    mocks.sendAuthOtp.mockResolvedValueOnce({
      success: false,
      error: "smtp error",
    });

    const resend = await requestAuthSignInOTP("keep@example.com");
    expect(resend.success).toBe(false);

    const stillThere = mocks.rows.find(
      row => row.identifier === "sign-in-otp-keep@example.com",
    );
    expect(stillThere?.value).toBe(`${initialOtp}:2`);
  });

  it("isolates rate-limit keys so ratelimit-<email> cannot collide with <email>", async () => {
    for (let i = 0; i < 3; i++) {
      expect(await requestAuthSignInOTP("victim@example.com")).toEqual({
        success: true,
      });
      vi.advanceTimersByTime(61_000);
    }

    // Attacker requests OTP for crafted address mirroring old `ratelimit-` prefix
    expect(await requestAuthSignInOTP("ratelimit-victim@example.com")).toEqual({
      success: true,
    });

    vi.advanceTimersByTime(61_000);
    const fourthVictim = await requestAuthSignInOTP("victim@example.com");
    expect(fourthVictim.success).toBe(false);
    if (!fourthVictim.success) {
      expect(fourthVictim.errorCode).toBe("RATE_LIMITED");
    }
  });
});
