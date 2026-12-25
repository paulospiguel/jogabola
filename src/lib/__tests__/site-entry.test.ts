import { describe, expect, it } from "vitest";
import { entryDestination } from "@/app/(public)/(website)/_components/entry-destination";

describe("public entry points", () => {
  it.each([
    ["open", false, "auth"],
    ["open", true, "arena"],
    ["limited", false, "waitlist"],
    ["limited", true, "waitlist"],
    ["invited", true, "arena"],
    ["invited", false, "waitlist"],
  ] as const)("routes %s with signedIn=%s to %s", (access, signedIn, expected) => {
    expect(entryDestination(access, signedIn)).toBe(expected);
  });
});
