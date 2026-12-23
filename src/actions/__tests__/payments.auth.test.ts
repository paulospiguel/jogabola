import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const returning = vi.fn();
  const updateReturning = vi.fn();
  const updateWhere = vi.fn(() => ({ returning: updateReturning }));
  const set = vi.fn(() => ({ where: updateWhere }));
  const onConflictDoNothing = vi.fn(() => ({ returning }));
  const onConflictDoUpdate = vi.fn().mockResolvedValue(undefined);
  const values = vi.fn(() => ({
    returning,
    onConflictDoNothing,
    onConflictDoUpdate,
  }));
  return {
    getSession: vi.fn(),
    guestCookie: vi.fn(),
    insert: vi.fn(() => ({ values })),
    onConflictDoNothing,
    onConflictDoUpdate,
    paymentFindFirst: vi.fn(),
    reservationFindFirst: vi.fn(),
    returning,
    set,
    selectResults: [] as unknown[][],
    update: vi.fn(() => ({ set })),
    updateReturning,
    updateWhere,
    uploadPrivateProof: vi.fn(),
    values,
  };
});

vi.mock("@/db/client", () => ({
  db: {
    async transaction(callback: (tx: unknown) => unknown) {
      return callback(this);
    },
    insert: mocks.insert,
    query: {
      matchReservations: { findFirst: mocks.reservationFindFirst },
      payments: { findFirst: mocks.paymentFindFirst },
    },
    select: vi.fn((fields: Record<string, unknown> = {}) => {
      const chain = {
        innerJoin: vi.fn(() => chain),
        where: vi.fn(() => ({
          limit: vi.fn(async () =>
            "teamId" in fields
              ? [{ teamId: 7, eventId: 11 }]
              : (mocks.selectResults.shift() ?? []),
          ),
          for: vi.fn(async () => [{ id: 11 }]),
        })),
      };
      return { from: vi.fn(() => chain) };
    }),
    update: mocks.update,
  },
}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: mocks.guestCookie }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/notifications", () => ({
  notifyPaymentValidationRequired: vi.fn(),
}));
vi.mock("@/lib/email", () => ({ sendPaymentProofRequest: vi.fn() }));
vi.mock("@/lib/analytics-server", () => ({ trackServerEvent: vi.fn() }));
vi.mock("@/lib/s3", () => ({
  uploadPrivateProof: mocks.uploadPrivateProof,
  deletePrivateProof: vi.fn(),
}));

const { createPayment, submitPaymentProof } = await import(
  "@/actions/payments/payments.actions"
);
const { verifyPaymentProof } = await import(
  "@/actions/payments/payment-verification.actions"
);

const paymentInput = {
  matchReservationId: 7,
  method: "cash" as const,
};

function proofInput(
  file = new File(["%PDF-1.6"], "proof.pdf", { type: "application/pdf" }),
) {
  const form = new FormData();
  form.set("paymentId", "9");
  form.set("file", file);
  return form;
}

const pricedSession = {
  attendanceStatus: "confirmed",
  priceCents: 1000,
  currency: "EUR",
  transferRequiresProof: true,
  archivedAt: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.selectResults.length = 0;
  mocks.guestCookie.mockReturnValue(undefined);
  mocks.paymentFindFirst.mockResolvedValue(undefined);
  mocks.returning.mockResolvedValue([{ id: 9 }]);
  mocks.updateReturning.mockResolvedValue([{ id: 9 }]);
});

describe("payment reservation authorization", () => {
  it("rejects an anonymous createPayment without a verified guest cookie", async () => {
    mocks.getSession.mockResolvedValue(null);
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "guest-user",
      guestAccessToken: "valid-token",
    });

    const result = await createPayment(paymentInput);

    expect(result).toEqual({
      success: false,
      error: { code: "FORBIDDEN" },
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("allows createPayment with the reservation guest cookie", async () => {
    mocks.getSession.mockResolvedValue(null);
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "guest-user",
      id: 7,
      matchSessionId: 4,
    });
    mocks.guestCookie.mockReturnValue({ value: "valid-cookie" });

    mocks.selectResults.push([pricedSession]);
    const result = await createPayment(paymentInput);

    expect(result.success).toBe(true);
    expect(mocks.reservationFindFirst).toHaveBeenCalled();
  });

  it("rejects a guest reservation on the waiting list before creating a payment", async () => {
    mocks.getSession.mockResolvedValue(null);
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "guest",
      id: 7,
      matchSessionId: 4,
    });
    mocks.guestCookie.mockReturnValue({ value: "valid-cookie" });
    mocks.selectResults.push([
      { ...pricedSession, attendanceStatus: "reserve" },
    ]);
    expect(await createPayment(paymentInput)).toEqual({
      success: false,
      error: { code: "ATTENDANCE_NOT_CONFIRMED" },
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("allows createPayment for the authenticated reservation owner", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "user-1",
      guestAccessToken: null,
    });
    mocks.selectResults.push([pricedSession]);

    const result = await createPayment(paymentInput);

    expect(result.success).toBe(true);
    expect(mocks.reservationFindFirst).toHaveBeenCalled();
  });

  it("uses the callup price and ignores a client-supplied amount", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "user-1",
      guestAccessToken: null,
    });
    mocks.selectResults.push([pricedSession]);

    const result = await createPayment({
      ...paymentInput,
      amountCents: 1,
      currency: "USD",
    } as typeof paymentInput);

    expect(result.success).toBe(true);
    expect(mocks.values).toHaveBeenCalledWith(
      expect.objectContaining({ amountCents: 1000, currency: "EUR" }),
    );
  });

  it("refuses a payment for a free callup", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "user-1",
      guestAccessToken: null,
    });
    mocks.selectResults.push([{ ...pricedSession, priceCents: 0 }]);

    const result = await createPayment(paymentInput);

    expect(result).toEqual({
      success: false,
      error: { code: "PAYMENT_NOT_REQUIRED" },
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("returns existing terminal payment idempotently without modifying it", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "user-1",
      guestAccessToken: null,
    });
    mocks.selectResults.push([pricedSession]);
    const existing = {
      id: 9,
      matchReservationId: 7,
      method: "mbway",
      status: "approved",
      amountCents: 1000,
    };
    mocks.paymentFindFirst.mockResolvedValue(existing);

    const result = await createPayment(paymentInput);

    expect(result).toEqual({ success: true, data: existing });
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it.each([
    "pending",
    "rejected",
  ])("does not overwrite a concurrent decision on a %s retry", async status => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "user-1",
      guestAccessToken: null,
    });
    mocks.selectResults.push([pricedSession]);
    mocks.paymentFindFirst.mockResolvedValue({
      id: 9,
      matchReservationId: 7,
      method: "mbway",
      status,
      revision: "8",
    });
    mocks.updateReturning.mockResolvedValue([]);
    expect(await createPayment(paymentInput)).toEqual({
      success: false,
      error: { code: "PAYMENT_CHANGED" },
    });
  });
  it("resets rejected or failed payment when retrying createPayment", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "user-1",
      guestAccessToken: null,
    });
    mocks.selectResults.push([pricedSession]);
    mocks.paymentFindFirst.mockResolvedValue({
      id: 9,
      matchReservationId: 7,
      method: "stripe",
      status: "failed",
      amountCents: 1000,
    });
    const updatedRow = {
      id: 9,
      matchReservationId: 7,
      method: "cash",
      status: "pending",
      amountCents: 1000,
      currency: "EUR",
    };
    mocks.updateReturning.mockResolvedValue([updatedRow]);

    const result = await createPayment(paymentInput);

    expect(result).toEqual({ success: true, data: updatedRow });
    expect(mocks.update).toHaveBeenCalled();
    expect(mocks.set).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "cash",
        amountCents: 1000,
        currency: "EUR",
        status: "pending",
      }),
    );
  });

  it("updates method when pending payment switches method", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "user-1",
      guestAccessToken: null,
    });
    mocks.selectResults.push([pricedSession]);
    mocks.paymentFindFirst.mockResolvedValue({
      id: 9,
      matchReservationId: 7,
      method: "mbway",
      status: "pending",
    });
    const updatedRow = {
      id: 9,
      matchReservationId: 7,
      method: "cash",
      status: "pending",
    };
    mocks.updateReturning.mockResolvedValue([updatedRow]);

    const result = await createPayment(paymentInput);

    expect(result).toEqual({ success: true, data: updatedRow });
    expect(mocks.set).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "cash",
        status: "pending",
      }),
    );
  });

  it("handles concurrent insert race via onConflictDoNothing fallback read", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "user-1", name: "User", email: "user@example.com" },
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "user-1",
      guestAccessToken: null,
    });
    mocks.selectResults.push([pricedSession]);
    const concurrentRow = {
      id: 14,
      matchReservationId: 7,
      method: "cash",
      status: "pending",
    };
    mocks.paymentFindFirst
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(concurrentRow);
    mocks.returning.mockResolvedValueOnce([]);

    const result = await createPayment(paymentInput);

    expect(mocks.onConflictDoNothing).toHaveBeenCalled();
    expect(result).toEqual({ success: true, data: concurrentRow });
  });

  it("rejects submitPaymentProof from a different authenticated user", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "stranger", name: "Other", email: "other@example.com" },
    });
    mocks.paymentFindFirst.mockResolvedValue({
      matchReservationId: 7,
      status: "pending",
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "owner",
      guestAccessToken: null,
    });

    const result = await submitPaymentProof(proofInput());

    expect(result).toEqual({
      success: false,
      error: { code: "FORBIDDEN" },
    });
  });

  it("rejects submitPaymentProof when payment is already finalized", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "owner", name: "Owner", email: "owner@example.com" },
    });
    mocks.paymentFindFirst.mockResolvedValue({
      matchReservationId: 7,
      status: "approved",
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "owner",
      guestAccessToken: null,
    });

    const result = await submitPaymentProof(proofInput());

    expect(result).toEqual({
      success: false,
      error: { code: "PAYMENT_ALREADY_FINALIZED" },
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it.each([
    {
      file: new File(["not an image"], "proof.png", { type: "image/png" }),
      code: "INVALID_FILE_TYPE",
    },
    {
      file: new File([new Uint8Array(2 * 1024 * 1024 + 1)], "proof.png", {
        type: "image/png",
      }),
      code: "FILE_TOO_LARGE",
    },
  ])("rejects invalid proof bytes before persisting, with $code", async ({
    file,
    code,
  }) => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "owner", name: "Owner", email: "owner@example.com" },
    });
    mocks.paymentFindFirst.mockResolvedValue({
      id: 9,
      matchReservationId: 7,
      method: "mbway",
      status: "pending",
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "owner",
      guestAccessToken: null,
    });
    mocks.selectResults.push([{ id: 22, archivedAt: null }]);

    expect(await submitPaymentProof(proofInput(file))).toEqual({
      success: false,
      error: { code },
    });
    expect(mocks.uploadPrivateProof).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("rejects verifyPaymentProof from a different authenticated user", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "stranger", name: "Other", email: "other@example.com" },
    });
    mocks.selectResults.push([{ id: 3, paymentId: 9 }]);
    mocks.paymentFindFirst.mockResolvedValue({
      matchReservationId: 7,
      status: "paid_unverified",
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "owner",
      guestAccessToken: null,
    });

    const result = await verifyPaymentProof({
      paymentProofId: 3,
      aiCheck: {
        decision: "needs_review",
        confidence: 0.5,
        riskFlags: [],
      },
    });

    expect(result).toEqual({
      success: false,
      error: { code: "FORBIDDEN" },
    });
  });

  it("rejects verifyPaymentProof when payment is already finalized", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "owner", name: "Owner", email: "owner@example.com" },
    });
    mocks.selectResults.push([{ id: 3, paymentId: 9 }]);
    mocks.paymentFindFirst.mockResolvedValue({
      matchReservationId: 7,
      status: "approved",
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "owner",
      guestAccessToken: null,
    });

    const result = await verifyPaymentProof({
      paymentProofId: 3,
      aiCheck: {
        decision: "likely_valid",
        confidence: 0.99,
        riskFlags: [],
      },
    });

    expect(result).toEqual({
      success: false,
      error: { code: "PAYMENT_ALREADY_FINALIZED" },
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("sanitizes client AI hints and requires manual review in verifyPaymentProof", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "owner", name: "Owner", email: "owner@example.com" },
    });
    mocks.selectResults.push([{ id: 3, paymentId: 9 }], [{ archivedAt: null }]);
    mocks.paymentFindFirst.mockResolvedValue({
      matchReservationId: 7,
      status: "paid_unverified",
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "owner",
      guestAccessToken: null,
    });

    const result = await verifyPaymentProof({
      paymentProofId: 3,
      aiCheck: {
        decision: "likely_valid",
        confidence: 0.99,
        extractedAmount: 10,
        extractedDate: "2026-12-01",
        extractedRecipient: "Clube Fake",
        riskFlags: [],
      },
    });

    expect(result.success).toBe(true);
    expect(mocks.values).toHaveBeenCalledWith({
      paymentProofId: 3,
      decision: "needs_review",
      confidence: 0,
      extractedAmount: null,
      extractedDate: null,
      extractedRecipient: null,
      riskFlags: ["unverified_client_hint"],
      rawCheck: {
        decision: "needs_review",
        confidence: 0,
        riskFlags: ["unverified_client_hint"],
      },
    });
    expect(mocks.set).toHaveBeenCalledWith(
      expect.objectContaining({ status: "review_required" }),
    );
  });

  it("guards verifyPaymentProof against TOCTOU downgrade if finalized concurrently", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "owner", name: "Owner", email: "owner@example.com" },
    });
    mocks.selectResults.push([{ id: 3, paymentId: 9 }], [{ archivedAt: null }]);
    mocks.paymentFindFirst.mockResolvedValue({
      matchReservationId: 7,
      status: "paid_unverified",
    });
    mocks.reservationFindFirst.mockResolvedValue({
      playerId: "owner",
      guestAccessToken: null,
    });
    mocks.updateReturning.mockResolvedValueOnce([]);

    const result = await verifyPaymentProof({
      paymentProofId: 3,
      aiCheck: {
        decision: "needs_review",
        confidence: 0.5,
        riskFlags: [],
      },
    });

    expect(result).toEqual({
      success: false,
      error: { code: "PAYMENT_ALREADY_FINALIZED" },
    });
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});
