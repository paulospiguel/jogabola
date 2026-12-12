import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  can: vi.fn(),
  canActOnReservation: vi.fn(),
  getSession: vi.fn(),
  selectResults: [] as unknown[][],
}));

vi.mock("@/db/client", () => {
  const makeChain = () => {
    const chain = {
      from: vi.fn(() => chain),
      innerJoin: vi.fn(() => chain),
      leftJoin: vi.fn(() => chain),
      where: vi.fn(() => ({
        limit: vi.fn(async () => mocks.selectResults.shift() ?? []),
      })),
    };
    return chain;
  };
  return {
    db: { select: vi.fn(() => makeChain()) },
  };
});
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/team-authz", () => ({
  can: mocks.can,
  canViewTeam: vi.fn(),
}));
vi.mock("@/lib/reservation-access", () => ({
  canActOnReservation: mocks.canActOnReservation,
}));
vi.mock("@/lib/action-helpers", () => ({
  withAuthAction: (_schema: unknown, handler: unknown) => handler,
}));

const { getPaymentById } = await import(
  "@/actions/payments/payment-queries.actions"
);

const paymentRow = {
  id: 42,
  status: "pending",
  method: "mbway",
  amountCents: 1000,
  currency: "EUR",
  payerName: "Convidado",
  payerId: "guest-user-1",
  matchReservationId: 77,
  teamId: 5,
  teamName: "FC Teste",
  eventTitle: "Pelada",
  eventId: 11,
  eventSlug: "pelada",
  transferRequiresProof: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.selectResults.length = 0;
  mocks.getSession.mockResolvedValue(null);
  mocks.can.mockResolvedValue(false);
  mocks.canActOnReservation.mockResolvedValue(false);
});

describe("getPaymentById authorization (QA-001)", () => {
  it("rejects anonymous caller without guestAccessToken", async () => {
    const res = await getPaymentById(42);

    expect(res).toEqual({ success: false, error: "UNAUTHORIZED" });
    expect(mocks.canActOnReservation).not.toHaveBeenCalled();
  });

  it("rejects anonymous caller with invalid guestAccessToken", async () => {
    mocks.selectResults.push([paymentRow]);
    mocks.canActOnReservation.mockResolvedValue(false);

    const res = await getPaymentById(42, "wrong-token");

    expect(res).toEqual({ success: false, error: "FORBIDDEN" });
    expect(mocks.canActOnReservation).toHaveBeenCalledWith(77, "wrong-token");
  });

  it("allows anonymous caller with valid guestAccessToken", async () => {
    mocks.selectResults.push([paymentRow]);
    mocks.canActOnReservation.mockResolvedValue(true);

    const res = await getPaymentById(42, "valid-token");

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.id).toBe(42);
      expect(res.data.eventSlug).toBe("pelada");
    }
    expect(mocks.canActOnReservation).toHaveBeenCalledWith(77, "valid-token");
  });

  it("rejects authenticated non-payer without payments.manage", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "other-user" },
    });
    mocks.selectResults.push([paymentRow]);
    mocks.can.mockResolvedValue(false);

    const res = await getPaymentById(42);

    expect(res).toEqual({ success: false, error: "FORBIDDEN" });
  });

  it("allows authenticated payer", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "guest-user-1" },
    });
    mocks.selectResults.push([paymentRow]);

    const res = await getPaymentById(42);

    expect(res.success).toBe(true);
  });

  it("returns PAYMENT_NOT_FOUND when payment does not exist", async () => {
    mocks.getSession.mockResolvedValue({
      session: {},
      user: { id: "guest-user-1" },
    });
    mocks.selectResults.push([]);

    const res = await getPaymentById(999);

    expect(res).toEqual({ success: false, error: "PAYMENT_NOT_FOUND" });
  });
});
