import { describe, expect, it } from "vitest";
import example from "../../docs/qa/clubes-e-equipas/etapa-6/exemplo-sintetico.json";
import { clubTeamReport } from "./club-team-measurement";

describe("club and team aggregate comparison", () => {
  it("keeps clicks, optional club branches and activation denominators separate", () => {
    const report = clubTeamReport(example);
    expect(report.environment).toBe("synthetic");
    expect(report.team.reference.rates).toEqual({
      teamCreation: 6 / 8,
      firstCallup: 4 / 8,
      response: 3 / 4,
      activation: 3 / 8,
      clubAssociation: 1 / 6,
    });
    expect(report.team.changePercentagePoints).toMatchObject({
      activation: -7.5,
      firstCallup: 0,
      clubAssociation: -16.67,
    });
    expect(report.club.comparison.rates.clubAssociation).toBe(3 / 4);
    expect(report.club.changePercentagePoints.activation).toBeNull();
    expect(report.club.reference.rates.response).toBeNull();
  });

  it("distinguishes no replies from missing evidence and empty denominators", () => {
    const empty = {
      clicks: 7,
      organisers: 0,
      firstTeams: 0,
      newClubs: 0,
      existingClubs: 0,
      firstCallups: 0,
      firstOther: 0,
    };
    const report = clubTeamReport({
      ...example,
      comparison: {
        ...example.comparison,
        team: empty,
        club: { ...example.comparison.club, firstOther: 0, newClubs: null },
      },
    });
    expect(
      Object.values(report.team.comparison.rates).every(v => v === null),
    ).toBe(true);
    expect(report.club.comparison.rates.activation).toBe(0);
    expect(report.club.comparison.rates.clubAssociation).toBeNull();
  });

  it.each([
    { consentVerified: false },
    { sameDefinitions: false },
    { schema: 2 },
    { environment: "preview" },
    { viewport: "all" },
    { account: "private" },
  ])("rejects unverified inputs and unknown fields", patch => {
    expect(() => clubTeamReport({ ...example, ...patch })).toThrow(
      "INVALID_AGGREGATES",
    );
  });

  it.each([
    { firstTeams: 9 },
    { firstTeams: null },
    { firstCallups: 7 },
    { firstOther: 5 },
    { newClubs: 6, existingClubs: 1 },
    { firstOther: -1 },
    { organisers: 1.9 },
    { firstTeams: "3" },
    { email: "not-exportable" },
    { clicks: Number.MAX_SAFE_INTEGER + 1 },
  ])("rejects impossible or identifying totals", patch => {
    expect(() =>
      clubTeamReport({
        ...example,
        reference: {
          ...example.reference,
          team: { ...example.reference.team, ...patch },
        },
      }),
    ).toThrow("INVALID_AGGREGATES");
  });

  it.each([
    { release: "aaaaaaa1" },
    { observedThrough: "2026-04-19" },
    { start: "2026-03-26", endExclusive: "2026-04-02" },
    { endExclusive: "2026-04-12" },
    { start: "2026-03-30" },
  ])("only compares complete, disjoint, equally long cohorts", patch => {
    expect(() =>
      clubTeamReport({
        ...example,
        comparison: { ...example.comparison, ...patch },
      }),
    ).toThrow("INCOMPARABLE_PERIODS");
  });

  it("never accepts a future production cut-off", () => {
    const data = { ...example, environment: "production" };
    expect(() => clubTeamReport(data, Date.parse("2026-04-19"))).toThrow(
      "INCOMPARABLE_PERIODS",
    );
    expect(clubTeamReport(data, Date.parse("2026-04-20")).environment).toBe(
      "production",
    );
  });
});
