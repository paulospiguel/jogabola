import { describe, expect, it } from "vitest";
import { PAYMENT_OVERVIEW_STATUS } from "@/constants/payments";
import type { SquadMember } from "@/hooks/use-dashboard";
import type { Payment } from "@/hooks/use-payments";
import {
  computePaymentsPulse,
  computeSquadPulse,
  parsePaymentAmount,
} from "./dashboard-panorama";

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

  it("parses formatted amounts and computes payments pulse accurately", () => {
    expect(parsePaymentAmount("15,50 €")).toBe(15.5);
    expect(parsePaymentAmount("€20.00")).toBe(20);

    const basePlayer = {
      id: "u1",
      name: "Jogador",
      isVerified: true,
      createdAt: "2026-01-01",
    };
    const baseEvent = { id: 1, title: "Jogo", status: "scheduled" };

    const payments: Payment[] = [
      {
        id: "1",
        amount: "100 €",
        method: "mbway",
        status: PAYMENT_OVERVIEW_STATUS.CONFIRMED,
        score: "high",
        date: "2026-12-18",
        player: basePlayer,
        event: baseEvent,
      },
      {
        id: "2",
        amount: "85 €",
        method: "cash",
        status: PAYMENT_OVERVIEW_STATUS.CONFIRMED,
        score: "high",
        date: "2026-12-18",
        player: basePlayer,
        event: baseEvent,
      },
      {
        id: "3",
        amount: "25 €",
        method: "transfer",
        status: PAYMENT_OVERVIEW_STATUS.VALIDATING,
        score: "medium",
        date: "2026-12-18",
        player: basePlayer,
        event: baseEvent,
      },
      {
        id: "4",
        amount: "20 €",
        method: "mbway",
        status: PAYMENT_OVERVIEW_STATUS.PENDING,
        score: "low",
        date: "2026-12-18",
        player: basePlayer,
        event: baseEvent,
      },
    ];

    // A second receipt may return another row for the same payment.
    expect(computePaymentsPulse([...payments, ...payments])).toEqual({
      receivedAmount: 185,
      pendingAmount: 45,
      awaitingValidationCount: 1,
      totalCount: 4,
    });
  });
});
