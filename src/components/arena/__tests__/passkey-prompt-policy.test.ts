import { describe, expect, it } from "vitest";
import { canRefuseForever, shouldOfferPasskey } from "../passkey-prompt-policy";

const fresh = { attempts: 0, refused: false, skippedThisSession: false };

describe("passkey prompt policy", () => {
  it("offers at most three times", () => {
    expect(shouldOfferPasskey(fresh)).toBe(true);
    expect(shouldOfferPasskey({ ...fresh, attempts: 2 })).toBe(true);
    expect(shouldOfferPasskey({ ...fresh, attempts: 3 })).toBe(false);
  });

  it("respects a dismissal, for the session or for good", () => {
    expect(shouldOfferPasskey({ ...fresh, skippedThisSession: true })).toBe(
      false,
    );
    expect(shouldOfferPasskey({ ...fresh, refused: true })).toBe(false);
  });

  it("lets people refuse for good from the second time on", () => {
    expect(canRefuseForever(1)).toBe(false);
    expect(canRefuseForever(2)).toBe(true);
  });
});
