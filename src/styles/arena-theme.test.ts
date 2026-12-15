import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/styles/globals.css", "utf8");
const themes = ["light", "dark"] as const;
const readableTokens = [
  "text",
  "text-sec",
  "text-muted",
  "primary",
  "success",
  "warning",
  "danger",
  "info",
  "highlight",
] as const;
const surfaces = ["bg", "bg-sec", "surface", "surface-el"] as const;

function themeBlock(theme: (typeof themes)[number]): string {
  const selector =
    theme === "light"
      ? 'html[data-arena-theme="light"],\nhtml[data-arena-theme="dark"] {'
      : 'html[data-arena-theme="dark"] {';
  const start =
    theme === "dark" ? css.lastIndexOf(selector) : css.indexOf(selector);
  if (start < 0) throw new Error(`Missing ${theme} theme block`);
  const end = css.indexOf("\n}", start);
  return css.slice(start, end);
}

function color(block: string, token: string): string {
  const value = block.match(
    new RegExp(`--arena-${token}:\\s*(#[0-9a-fA-F]{6})`),
  )?.[1];
  if (!value) throw new Error(`Missing --arena-${token}`);
  return value;
}

function luminance(hex: string): number {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)
    ?.map(value => Number.parseInt(value, 16) / 255);
  if (!channels || channels.length !== 3)
    throw new Error(`Invalid color ${hex}`);
  const linear = channels.map(value =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground: string, background: string): number {
  const values = [luminance(foreground), luminance(background)].sort(
    (a, b) => b - a,
  );
  return (values[0] + 0.05) / (values[1] + 0.05);
}

describe("Arena theme color contract", () => {
  it.each(themes)("keeps text and status colors readable in %s", theme => {
    const block = themeBlock(theme);
    for (const token of readableTokens) {
      for (const surface of surfaces) {
        expect(
          contrast(color(block, token), color(block, surface)),
          `${theme}: ${token} on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it.each(themes)("keeps the primary label readable in %s", theme => {
    const block = themeBlock(theme);
    expect(
      contrast(color(block, "primary-foreground"), color(block, "primary")),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it.each(themes)("keeps control edges visible in %s", theme => {
    const block = themeBlock(theme);
    for (const surface of surfaces) {
      expect(
        contrast(color(block, "control"), color(block, surface)),
        `${theme}: border on ${surface}`,
      ).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("Arena light dashboard surfaces", () => {
  const rules = css.replace(/\s+/g, " ").split("}");
  function lightRule(selector: string, declaration: string) {
    return rules.some(rule => {
      const [selectors, properties] = rule.split("{");
      return (
        selectors.includes('html[data-arena-theme="light"]') &&
        selectors.includes(selector) &&
        properties?.includes(declaration)
      );
    });
  }

  it.each([
    ".jb-arena::before",
    ".jb-arena-bg",
  ])("removes the dark decoration %s", selector => {
    expect(lightRule(selector, "display: none")).toBe(true);
  });

  it.each([
    ".jb-card",
    ".jb-esports-panel",
    ".jb-tier-card",
    ".jb-hero-card",
  ])("uses an opaque surface for %s", selector => {
    expect(lightRule(selector, "background: var(--arena-surface)")).toBe(true);
  });

  it("keeps decorative borders softer than control edges", () => {
    const theme = themeBlock("light");
    expect(
      contrast(color(theme, "border"), color(theme, "surface")),
    ).toBeLessThan(1.5);
    expect(
      lightRule('[data-slot="input"]', "border-color: var(--arena-control)"),
    ).toBe(true);
  });
});
