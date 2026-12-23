import { describe, expect, it } from "vitest";
import {
  PAYMENT_OVERVIEW_STATUS,
  type PaymentOverviewStatus,
} from "@/constants/payments";
import type { SquadMember } from "@/hooks/use-dashboard";
import { computePaymentsPulse, computeSquadPulse } from "./dashboard-panorama";

describe("dashboard-panorama", () => {
  it("computes squad verification and tactical sector breakdown", () => {
    const squad: SquadMember[] = [
      {
        id: 1,
        name: "A",
        role: "owner",
        position: "GK",
        status: "confirmed",
        isVerified: true,
      },
      {
        id: 2,
        name: "B",
        role: "member",
        position: "DEF",
        status: "confirmed",
        isVerified: true,
      },
      {
        id: 3,
        name: "C",
        role: "member",
        position: "MID",
        status: "pending",
        isVerified: false,
      },
      {
        id: 4,
        name: "D",
        role: "member",
        position: "FWD",
        status: "confirmed",
        isVerified: true,
      },
      {
        id: 5,
        name: "E",
        role: "member",
        position: "MID",
        status: "new",
        isVerified: false,
      },
    ];

    expect(computeSquadPulse(squad)).toEqual({
      total: 5,
      verified: 3,
      unverified: 2,
      sectors: { gk: 1, def: 1, mid: 2, fwd: 1 },
    });
  });

  const money = (cents: number, currency: string) => `${cents} ${currency}`;
  function payment(
    id: number,
    status: PaymentOverviewStatus,
    currency = "EUR",
    amountCents = 750,
  ) {
    return { id: String(id), status, currency, amountCents };
  }

  it("keeps the unpaid balance separate from receipts awaiting review", () => {
    const rows = [
      ...Array.from({ length: 18 }, (_, i) =>
        payment(i, PAYMENT_OVERVIEW_STATUS.CONFIRMED),
      ),
      payment(18, "pending"),
      payment(19, "validating"),
    ];
    expect(computePaymentsPulse([...rows, ...rows], money)).toEqual({
      received: "13500 EUR",
      pending: "750 EUR",
      validating: "750 EUR",
      awaitingValidationCount: 1,
      totalCount: 20,
    });
  });
  it("formats cents per currency and ignores closed or refused amounts", () => {
    const rows = [
      payment(1, "pending", "EUR", 123456),
      payment(2, "pending", "USD", 900),
      payment(3, "validating", "USD", 810),
      payment(4, "refunded"),
      payment(5, "credited"),
      payment(6, "refused"),
    ];
    expect(computePaymentsPulse(rows, money)).toMatchObject({
      pending: "123456 EUR · 900 USD",
      validating: "810 USD",
      awaitingValidationCount: 1,
    });
  });
  it("shows a review balance without suggesting a pending debt", () => {
    expect(
      computePaymentsPulse([payment(7, "validating")], money),
    ).toMatchObject({
      pending: "",
      validating: "750 EUR",
      received: "0 EUR",
    });
  });
});
