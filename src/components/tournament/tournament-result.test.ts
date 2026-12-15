import { describe, expect, it } from "vitest";
import {
  buildTopScorerKeys,
  buildTournamentMetadata,
  formatTournamentPoints,
  resolveTopScorers,
} from "./tournament-result";
import type { TournamentSharedResult } from "./tournament-share";

const fixture: TournamentSharedResult = {
  name: "Torneio",
  teams: [
    { id: "t1", n: "Leões", c: "#7CFF4F" },
    { id: "t2", n: "Águias", c: "#38BDF8" },
    { id: "t3", n: "Tigres", c: "#FACC15" },
  ],
  s: [
    ["t1", 6, 4, 1],
    ["t2", 3, 2, 2],
    ["t3", 1, 1, 4],
  ],
  top: [["Rui", 3]],
};

describe("buildTournamentMetadata", () => {
  it("builds the exact metadata contract for a valid shared result", () => {
    expect(buildTournamentMetadata(fixture)).toEqual({
      title: "Leões venceu o Torneio · JogaBola",
      description:
        "Melhor marcador: Rui (3 golos) · 3 equipas · Torneio registado com o Cronómetro JogaBola — sem login.",
    });
  });

  it("returns the exact fallback title for an invalid result", () => {
    expect(buildTournamentMetadata(null)).toEqual({
      title: "Resultado do torneio · JogaBola",
    });
  });

  it("normalizes tied and unfiltered scorers consistently in metadata", () => {
    expect(
      buildTournamentMetadata({
        ...fixture,
        top: [
          ["Zé", 2],
          ["Ana", 2],
          ["", 5],
          ["Bruno", 1],
        ],
      }),
    ).toEqual({
      title: "Leões venceu o Torneio · JogaBola",
      description:
        "Melhor marcador: Ana, Zé (2 golos) · 3 equipas · Torneio registado com o Cronómetro JogaBola — sem login.",
    });
  });
});

describe("buildTopScorerKeys", () => {
  it("produces stable collision-free keys for duplicate scorer rows", () => {
    expect(
      buildTopScorerKeys([
        ["Rui", 3],
        ["Rui", 3],
        ["Ana", 3],
        ["Rui", 3],
      ]),
    ).toEqual(["Rui:3:1", "Rui:3:2", "Ana:3:1", "Rui:3:3"]);
  });
});

describe("formatTournamentPoints", () => {
  const ptFormat = (count: number) => (count === 1 ? "1 pt" : `${count} pts`);
  const icuPtBuggyForZero = (count: number) =>
    count === 0 || count === 1 ? `${count} pt` : `${count} pts`;
  const icuEs = (count: number) => (count === 1 ? "1 pto" : `${count} ptos`);

  it("renders zero points using plural form even when locale rules treat 0 as singular", () => {
    expect(formatTournamentPoints(0, icuPtBuggyForZero)).toBe("0 pts");
    expect(formatTournamentPoints(0, ptFormat)).toBe("0 pts");
    expect(formatTournamentPoints(0, icuEs)).toBe("0 ptos");
  });

  it("preserves singular for 1 point and plural for multiple points", () => {
    expect(formatTournamentPoints(1, icuPtBuggyForZero)).toBe("1 pt");
    expect(formatTournamentPoints(6, icuPtBuggyForZero)).toBe("6 pts");
    expect(formatTournamentPoints(1, icuEs)).toBe("1 pto");
  });
});

describe("resolveTopScorers", () => {
  it("keeps only the highest positive scorers sorted by name", () => {
    expect(
      resolveTopScorers([
        ["Zé", 2],
        ["Bruno", 1],
        ["Ana", 2],
      ]),
    ).toEqual([
      ["Ana", 2],
      ["Zé", 2],
    ]);
  });

  it("filters blank names and non-positive goal counts", () => {
    expect(
      resolveTopScorers([
        ["   ", 4],
        ["Rui", 0],
        ["Pedro", -1],
      ]),
    ).toEqual([]);
  });
});
