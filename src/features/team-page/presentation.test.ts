import { describe, expect, it } from "vitest";
import { initialPage, readable } from "./model";
import {
  dateParts,
  entries,
  homeSections,
  initials,
  isMainSection,
  leaderboard,
  sectionFromHash,
} from "./presentation";

describe("Team page presentation", () => {
  it("keeps editorial lines, accents and duplicate entries", () => {
    const rows = entries("  João | Defesa\n\nLúcia\nLúcia");
    expect(rows.map(r => r.label)).toEqual(["João", "Lúcia", "Lúcia"]);
    expect(new Set(rows.map(r => r.id)).size).toBe(3);
    expect(initials("Boleiros da Fiel")).toBe("BDF");
  });
  it("orders numeric scores only", () => {
    expect(
      leaderboard("Ana | 2\nJosé\nRui | 9\nFilipe | 9").map(r => [
        r.label,
        r.rank,
      ]),
    ).toEqual([
      ["Rui", 1],
      ["Filipe", 1],
      ["Ana", 3],
      ["José", null],
    ]);
    expect(leaderboard("Ana | 2\nDan | 10")[0].label).toBe("Dan");
    expect(leaderboard("Ana | 2\nDan | 10 jogos")[0].label).toBe("Ana");
  });
  it("keeps local time across UI languages", () => {
    expect(dateParts("2026-07-14T21:00", "pt")).toMatchObject({
      day: "14",
      hour: "21:00",
    });
  });
  it("only navigates enabled sections", () => {
    expect(sectionFromHash("#team-agenda", ["agenda"])).toBe("agenda");
    expect(sectionFromHash("#team-partners", ["stats"])).toBe("overview");
  });
  it("avoids low contrast even on opposite sides of the ink threshold", () => {
    expect(readable("#777777", "#757575")).toBe("#ffffff");
  });
});
it("keeps the menu short and respects published order, visibility and empty content", () => {
  const p = initialPage("");
  p.sections = [
    "history",
    "gallery",
    "stats",
    "agenda",
    "partners",
    "roster",
    "scorers",
  ];
  p.trophies = "Hidden";
  p.scorers = "Ana | 3";
  p.gallery = ["photo"];
  expect(p.sections.filter(isMainSection)).toEqual([
    "history",
    "agenda",
    "roster",
  ]);
  expect(homeSections(p)).toEqual(["gallery", "scorers"]);
  expect(sectionFromHash("#team-scorers", p.sections)).toBe("scorers");
});
