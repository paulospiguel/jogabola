import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lob } from "../field-motion";
import { goalFrame, netPath } from "../net-path";
import { scoreDigits } from "../score-digits";

const rolled = (before: string, now: string) =>
  scoreDigits(before, now)
    .filter(digit => digit.from !== undefined)
    .map(({ from, to }) => `${from}>${to}`);

describe("score digits", () => {
  it("rolls only the digits that changed", () => {
    expect(rolled("8 de 14 confirmados", "9 de 14 confirmados")).toEqual([
      "8>9",
    ]);
    expect(rolled("19,50 €", "24,50 €")).toEqual(["1>2", "9>4"]);
  });

  it("keeps the capacity still when the count gains a digit", () => {
    expect(rolled("9 / 14", "10 / 14")).toEqual(["0>1", "9>0"]);
    expect(rolled("10 / 14", "9 / 14")).toEqual(["0>9"]);
  });

  it("always spells the current value", () => {
    const text = (before: string, now: string) =>
      scoreDigits(before, now)
        .map(digit => digit.to)
        .join("");
    expect(text("", "3 vagas")).toBe("3 vagas");
    expect(text("12", "Completo")).toBe("Completo");
  });
});

describe("goal and pass geometry", () => {
  it("ends the goal with a still net and the ball inside it", () => {
    const { force, x, y } = goalFrame(1);
    expect([force, x, y]).toEqual([0, 138, 58]);
    expect(netPath(20)).not.toBe(netPath(0));
  });

  it("lobs the ball from the button to the vacancy", () => {
    const points = lob({ x: 0, y: 500 }, { x: 200, y: 100 });
    expect(points[0]).toEqual({ x: 0, y: 500 });
    expect(points.at(-1)).toEqual({ x: 200, y: 100 });
    expect(points[6].y).toBeLessThan(300);
  });
});

describe("motion stylesheet", () => {
  it("only animates when the user allows motion", () => {
    const css = readFileSync("src/styles/motion.css", "utf8");
    const guard = css.indexOf("@media (prefers-reduced-motion: no-preference)");
    const animations = [...css.matchAll(/^\s*animation:/gmu)];
    expect(animations.length).toBeGreaterThan(5);
    for (const match of animations) expect(match.index).toBeGreaterThan(guard);
  });
});
