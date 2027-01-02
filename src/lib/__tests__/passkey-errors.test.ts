import { describe, expect, it } from "vitest";
import { normalizePasskeyError } from "../auth-client";

describe("normalizePasskeyError", () => {
  it.each([
    ["ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY", "cancelled"],
    ["ERROR_CEREMONY_ABORTED", "cancelled"],
    ["ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED", "alreadyRegistered"],
    ["ERROR_INVALID_RP_ID", "rpIdMismatch"],
    ["UNKNOWN_ERROR", "failed"],
  ])("maps the plugin code %s to %s", (code, expected) => {
    expect(normalizePasskeyError({ code, message: "x" })).toBe(expected);
  });

  it("still reads raw browser errors", () => {
    expect(normalizePasskeyError({ name: "NotAllowedError" })).toBe(
      "cancelled",
    );
  });
});
