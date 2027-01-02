import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authorizeGuest: vi.fn(),
  getAuthUser: vi.fn(),
  loadProof: vi.fn(),
  managePayments: vi.fn(),
  sign: vi.fn(),
}));

vi.mock("@/db/client", () => ({
  db: {
    select: () => {
      const query = {
        from: () => query,
        innerJoin: () => query,
        where: () => query,
        limit: mocks.loadProof,
      };
      return query;
    },
  },
}));
vi.mock("@/lib/action-helpers", () => ({ getAuthUser: mocks.getAuthUser }));
vi.mock("@/lib/reservation-access", () => ({
  canActOnReservation: mocks.authorizeGuest,
}));
vi.mock("@/lib/team-authz", () => ({ can: mocks.managePayments }));
vi.mock("@/lib/s3", () => ({ getPrivateProofDownloadUrl: mocks.sign }));

const { GET } = await import("./route");

function requestProof() {
  return GET(new Request("http://localhost/api/payment-proofs/7"), {
    params: Promise.resolve({ proofId: "7" }),
  });
}

const proof = {
  paymentId: 5,
  reservationId: 22,
  playerId: "payer",
  teamId: 13,
  fileUrl: "payment-proofs/5/sample.pdf",
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.loadProof.mockResolvedValue([{ ...proof, createdAt: new Date() }]);
  mocks.authorizeGuest.mockResolvedValue(false);
  mocks.getAuthUser.mockResolvedValue(null);
  mocks.managePayments.mockResolvedValue(false);
  mocks.sign.mockResolvedValue(
    "https://storage.example.test/synthetic-signed-link",
  );
});

describe("private payment proof downloads", () => {
  it.each([
    "payer",
    "staff",
    "guest",
  ])("issues a private redirect for an authorized %s", async actor => {
    if (actor === "guest") {
      mocks.authorizeGuest.mockResolvedValue(true);
    } else {
      mocks.getAuthUser.mockResolvedValue({ id: actor });
      mocks.managePayments.mockResolvedValue(actor === "staff");
    }

    const response = await requestProof();
    expect(response.status).toBe(307);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("location")).toBe(
      "https://storage.example.test/synthetic-signed-link",
    );
    expect(mocks.sign).toHaveBeenCalledExactlyOnceWith(proof.fileUrl);
  });

  it("uses the same missing response for unrelated and expired proofs", async () => {
    mocks.getAuthUser.mockResolvedValue({ id: "another-athlete" });
    expect((await requestProof()).status).toBe(404);

    mocks.getAuthUser.mockResolvedValue({ id: "payer" });
    mocks.loadProof.mockResolvedValue([{ ...proof, createdAt: new Date(0) }]);
    expect((await requestProof()).status).toBe(404);
    expect(mocks.sign).not.toHaveBeenCalled();
  });
});
