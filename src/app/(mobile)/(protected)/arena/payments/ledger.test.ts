import { describe, expect, it } from "vitest";
import type { Charge } from "@/hooks/use-payments";
import {
  paymentProofPath,
  paymentProofReference,
} from "@/lib/payment-proof-url";
import {
  clearFilter,
  groupCharges,
  isEditable,
  selectCharges,
  totalLabel,
  totals,
} from "./ledger";

const sample: Charge = {
  id: "PAY-1",
  amount: "5 €",
  amountCents: 500,
  currency: "EUR",
  status: "validating",
  version: "1:2",
  method: "mbway",
  date: "2026-12-19",
  event: {
    id: 5,
    title: "Treino",
    startsAt: "2026-12-18T19:00:00Z",
    status: "confirmed",
  },
  player: { id: "a", name: "Inês", createdAt: "", isVerified: true },
  transferRequiresProof: true,
};
const rows = [
  sample,
  { ...sample, id: "PAY-2", status: "confirmed", amountCents: 250 },
  { ...sample, id: "PAY-3", status: "refunded" },
  { ...sample, id: "PAY-4", status: "credited" },
] satisfies Charge[];
describe("payments workspace", () => {
  it("excludes historic adjustments from settlement progress", () => {
    expect(totals(rows)).toMatchObject({
      expected: 750,
      confirmed: 250,
      validating: 500,
      percent: 33,
    });
    expect(selectCharges(rows, "", clearFilter, false)).toHaveLength(2);
    expect(
      selectCharges(rows, "", { ...clearFilter, status: "credited" }, false),
    ).toEqual([rows[3]]);
    expect(rows.map(isEditable)).toEqual([true, true, false, false]);
  });
  it("distinguishes recurring sessions and searches across accents", () => {
    const recurring = [
      ...rows,
      { ...sample, id: "PAY-5", event: { ...sample.event, id: 8 } },
    ];
    expect(groupCharges(recurring, p => p.event.id)).toHaveLength(2);
    expect(
      selectCharges(recurring, "ines", { eventId: 8, status: "validating" }),
    ).toEqual([recurring[4]]);
    expect(
      selectCharges(rows, "PAY-2", { eventId: 5, status: "validating" }),
    ).toEqual([]);
  });
  it("keeps currencies separate", () => {
    expect(
      totalLabel(
        [sample, { ...sample, currency: "GBP", id: "PAY-7" }],
        (n, c) => n + c,
      ),
    ).toBe("500EUR · 500GBP");
  });
  it("limits proof links to the correct payment and storage prefix", () => {
    const base = "https://files.example.test";
    const url = `${base}/payment-proofs/7/user-example.pdf`;
    const key = "payment-proofs/7/user-example.pdf";
    expect(paymentProofReference(url, 7, base)).toEqual({
      key,
      extension: "pdf",
    });
    expect(paymentProofReference(url, 8, base)).toBeUndefined();
    expect(paymentProofReference(url, 7, `${base}/assets`)).toBeUndefined();
    expect(
      paymentProofReference(`${url}/../other.jpg`, 7, base),
    ).toBeUndefined();
    expect(paymentProofPath(4, new Date(), key, 7)).toBe(
      "/api/payment-proofs/4?file=proof.pdf",
    );
    expect(paymentProofPath(4, new Date(0), key, 7)).toBeUndefined();
  });
});
