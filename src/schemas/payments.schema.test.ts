import { describe, expect, it } from "vitest";
import {
  submitPaymentProofSchema,
  upsertTeamPaymentSettingsSchema,
} from "./payments.schema";

describe("submitPaymentProofSchema", () => {
  const form = (entries: Record<string, string | File>) => {
    const data = new FormData();
    for (const [key, value] of Object.entries(entries)) data.set(key, value);
    return data;
  };
  const file = new File(["x"], "proof.png", { type: "image/png" });

  it("accepts a form without notes", () => {
    const parsed = submitPaymentProofSchema.safeParse(
      form({ paymentId: "7", file }),
    );
    expect(parsed.success).toBe(true);
    expect(parsed.data?.paymentId).toBe(7);
  });

  it.each([
    ["a plain object", { paymentId: 7, file }],
    ["a missing file", form({ paymentId: "7" })],
    ["a text file field", form({ paymentId: "7", file: "proof" })],
    ["a missing payment", form({ file })],
  ])("rejects %s", (_, input) => {
    expect(submitPaymentProofSchema.safeParse(input).success).toBe(false);
  });
});

describe("upsertTeamPaymentSettingsSchema", () => {
  it("accepts settings without the optional transfer fields", () => {
    const parsed = upsertTeamPaymentSettingsSchema.safeParse({ teamId: 1 });
    expect(parsed.success).toBe(true);
    expect(parsed.data).toMatchObject({
      cashEnabled: true,
      transferEnabled: false,
    });
  });

  it("removes spaces from the IBAN", () => {
    const parsed = upsertTeamPaymentSettingsSchema.parse({
      teamId: 1,
      transferIban: "PT50 0002 0123 1234 5678 9015 4",
    });
    expect(parsed.transferIban).toBe("PT50000201231234567890154");
  });
});
