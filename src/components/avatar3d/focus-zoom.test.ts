import { describe, expect, it } from "vitest";
import { classifyFocusZone, resolveFocusFromPoint } from "./focus-zoom";

describe("avatar3d focus zoom", () => {
  it("classifies body zones along the vertical axis", () => {
    expect(classifyFocusZone(1.56)).toEqual({ zone: "head", distance: 1.25 });
    expect(classifyFocusZone(1.18)).toEqual({ zone: "torso", distance: 1.52 });
    expect(classifyFocusZone(0.68)).toEqual({ zone: "legs", distance: 1.55 });
    expect(classifyFocusZone(0.18)).toEqual({ zone: "boots", distance: 1.38 });
  });

  it("clamps focus height and damps lateral offsets to keep the subject framed", () => {
    const top = resolveFocusFromPoint({ x: 0.9, y: 2.1, z: -0.9 });
    expect(top.zone).toBe("head");
    expect(top.target).toEqual([0.22, 1.64, -0.22]);

    const bottom = resolveFocusFromPoint({ x: -0.1, y: 0.02, z: 0.1 });
    expect(bottom.zone).toBe("boots");
    expect(bottom.target[1]).toBe(0.14);
    expect(bottom.target[0]).toBeCloseTo(-0.045, 5);
    expect(bottom.target[2]).toBeCloseTo(0.045, 5);
  });
});
