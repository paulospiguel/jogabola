import { describe, expect, it } from "vitest";
import {
  AVATAR_PRESETS,
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_MUSCLE,
  defaultAvatarConfigFromSeed,
  HEIGHT_RANGE,
  MUSCLE_PRESETS,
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
      muscle: 2.5,
      belly: -3,
      bulk: "x",
    });
    expect(cfg?.skin).toBe("s3");
    expect(cfg?.hair).toBe("Long");
    expect(cfg?.height).toBe(HEIGHT_RANGE.max);
    expect(cfg?.muscle).toBe(1);
    expect(cfg?.belly).toBe(0);
    expect(cfg?.bulk).toBe(0);
  });

  it("defaults muscle for legacy saved configs without muscle", () => {
    const { muscle: _omitted, ...legacy } = DEFAULT_AVATAR_CONFIG;
    const cfg = sanitizeAvatarConfig(legacy);
    expect(cfg?.muscle).toBe(DEFAULT_MUSCLE);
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

describe("defaultAvatarConfigFromSeed", () => {
  it("is deterministic and produces valid sanitized configs", () => {
    const a = defaultAvatarConfigFromSeed("player-42");
    const b = defaultAvatarConfigFromSeed("player-42");
    expect(a).toEqual(b);
    expect(sanitizeAvatarConfig(a)).toEqual(a);
    expect(MUSCLE_PRESETS.some(p => p.value === a.muscle)).toBe(true);
  });
});
