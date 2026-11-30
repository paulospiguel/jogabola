import { describe, expect, it } from "vitest";
import {
  AVATAR_PRESETS,
  DEFAULT_AVATAR_CONFIG,
  HEIGHT_RANGE,
  sanitizeAvatarConfig,
} from "./avatar-config";

describe("sanitizeAvatarConfig", () => {
  it("returns null for non-objects", () => {
    expect(sanitizeAvatarConfig(null)).toBeNull();
    expect(sanitizeAvatarConfig("x")).toBeNull();
  });

  it("keeps every preset unchanged", () => {
    for (const preset of AVATAR_PRESETS) {
      expect(sanitizeAvatarConfig(preset.config)).toEqual(preset.config);
    }
  });

  it("clamps sliders and falls back on unknown ids", () => {
    const cfg = sanitizeAvatarConfig({
      gender: "female",
      skin: "nope",
      hair: "Buzzed",
      height: 9,
      belly: -3,
      bulk: "x",
    });
    expect(cfg?.skin).toBe("s3");
    expect(cfg?.hair).toBe("Long");
    expect(cfg?.height).toBe(HEIGHT_RANGE.max);
    expect(cfg?.belly).toBe(0);
    expect(cfg?.bulk).toBe(0);
  });

  it("only allows a beard on the male base", () => {
    expect(
      sanitizeAvatarConfig({
        ...DEFAULT_AVATAR_CONFIG,
        gender: "female",
        beard: true,
      })?.beard,
    ).toBe(false);
  });
});
