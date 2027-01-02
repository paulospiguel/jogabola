import { describe, expect, it } from "vitest";
import { siteTheme } from "./site-theme";

describe("public site appearance", () => {
  it.each([
    ["dark", "dark"],
    ["light", "light"],
    [undefined, "light"],
    ["system", "light"],
  ])("reads %s as %s", (cookie, expected) => {
    expect(siteTheme(cookie)).toBe(expected);
  });
});
