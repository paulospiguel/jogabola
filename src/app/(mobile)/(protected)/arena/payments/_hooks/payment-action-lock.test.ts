import { describe, expect, it } from "vitest";
import {
  acquirePaymentActionLock,
  releasePaymentActionLock,
} from "./payment-action-lock";

describe("payment action lock", () => {
  it("rejects a repeated action until the first action finishes", () => {
    const lock = { current: false };

    expect(acquirePaymentActionLock(lock)).toBe(true);
    expect(acquirePaymentActionLock(lock)).toBe(false);
    releasePaymentActionLock(lock);
    expect(acquirePaymentActionLock(lock)).toBe(true);
  });
});
