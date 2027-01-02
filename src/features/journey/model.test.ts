import { describe, expect, it } from "vitest";
import {
  availablePerspectives,
  buildTimeline,
  type JourneyData,
  shouldOfferFirstTeam,
  teamsFor,
} from "./model";

const shared = {
  id: 2,
  name: "Sul",
  owner: false,
  athlete: true,
  staff: "coach",
} as const;
const owner = {
  id: 1,
  name: "Norte",
  owner: true,
  athlete: false,
  staff: null,
};
const data: JourneyData = {
  teams: [shared, owner],
  clubs: [{ id: 1, name: "Centro", owner: false, role: "admin" }],
  assessments: [],
  confirmations: [],
  career: [],
};

describe("personal perspectives", () => {
  it("uses each real link, once per team, without mutating the account", () => {
    expect(availablePerspectives(data)).toEqual([
      "all",
      "athlete",
      "organiser",
      "staff",
      "clubs",
    ]);
    expect(teamsFor(data.teams, "athlete")).toEqual([shared]);
    expect(teamsFor(data.teams, "staff")).toEqual([shared]);
    expect(teamsFor(data.teams, "organiser")).toEqual([owner]);
    expect(teamsFor(data.teams, "clubs")).toEqual([]);
    expect(teamsFor(data.teams, "all")).toEqual([shared, owner]);
  });
  it("omits empty and unavailable perspectives and retains personal history after leaving", () => {
    const empty = { ...data, teams: [], clubs: null };
    expect(availablePerspectives(empty)).toEqual(["all"]);
    expect(
      availablePerspectives({
        ...empty,
        career: [{ teamName: "Sul", startYear: 2016, endYear: null }],
      }),
    ).toEqual(["all", "athlete"]);
    expect(
      availablePerspectives({
        ...empty,
        assessments: [{ primaryPosition: "GK", overall: 6 }],
      }),
    ).toEqual(["all", "athlete"]);
  });
  it("offers a first-team path with history or assessment, only when both current lists loaded empty", () => {
    const noLinks = {
      ...data,
      teams: [],
      clubs: [],
      confirmations: [
        { year: 2022, total: 2, games: 1, training: 1, challenges: 0 },
      ],
      career: [
        { teamName: "Um clube anterior", startYear: 2020, endYear: 2021 },
      ],
    };
    expect(shouldOfferFirstTeam(noLinks)).toBe(true);
    expect(
      shouldOfferFirstTeam({
        ...noLinks,
        assessments: [{ primaryPosition: "MID", overall: 6.5 }],
      }),
    ).toBe(true);
    expect(shouldOfferFirstTeam({ ...noLinks, teams: null })).toBe(false);
    expect(shouldOfferFirstTeam({ ...noLinks, clubs: null })).toBe(false);
    expect(shouldOfferFirstTeam({ ...noLinks, teams: [owner] })).toBe(false);
  });
  it("groups by the actual start year without turning spells into confirmed call-ups", () => {
    const yearly = {
      year: 2023,
      total: 3,
      games: 1,
      training: 1,
      challenges: 0,
    };
    const spell = { teamName: "Norte", startYear: 2023, endYear: 2024 };
    const current = { teamName: "Sul", startYear: 2025, endYear: null };
    expect(buildTimeline([yearly], [spell, current, spell])).toEqual([
      { year: 2025, career: [current] },
      { year: 2023, record: yearly, career: [spell] },
    ]);
    expect(buildTimeline(null, [spell])).toEqual([
      { year: 2023, career: [spell] },
    ]);
    expect(buildTimeline([yearly], null)).toEqual([
      { year: 2023, record: yearly, career: [] },
    ]);
  });
});
