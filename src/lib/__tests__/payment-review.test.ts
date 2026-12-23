import { describe, expect, it } from "vitest";
import { reviewDestination, supportsProof } from "@/lib/payment-review";

const settings = {
  mbwayEnabled: true,
  mbwayName: " Test ",
  mbwayPhone: "900 000 042",
  transferEnabled: true,
  transferName: "Test",
  transferIban: "PT50 0000 0000 0123",
  payoutReconfigureRequiredAt: null,
};
describe("charge references", () => {
  it("exposes only the holder and the method-specific suffix", () => {
    expect(reviewDestination("mbway", settings)).toEqual({
      name: "Test",
      suffix: "042",
    });
    expect(reviewDestination("transfer", settings)).toEqual({
      name: "Test",
      suffix: "0123",
    });
    expect(reviewDestination("cash", settings)).toBeNull();
  });
  it("does not expose inactive, incomplete or previous-owner accounts", () => {
    expect(
      reviewDestination("transfer", { ...settings, transferEnabled: false }),
    ).toBeNull();
    expect(
      reviewDestination("mbway", { ...settings, mbwayPhone: null }),
    ).toBeNull();
    expect(
      reviewDestination("mbway", {
        ...settings,
        payoutReconfigureRequiredAt: new Date(),
      }),
    ).toBeNull();
    expect(reviewDestination("transfer", null)).toBeNull();
  });
  it.each([
    "mbway",
    "transfer",
  ])("aligns proof request and upload for %s", method => {
    for (const status of ["pending", "paid_unverified", "review_required"])
      expect(supportsProof(method, status)).toBe(true);
    for (const status of [
      "approved",
      "paid",
      "credited",
      "refunded",
      "rejected",
      "failed",
      "future",
    ])
      expect(supportsProof(method, status)).toBe(false);
    expect(supportsProof("cash", "pending")).toBe(false);
  });
});
