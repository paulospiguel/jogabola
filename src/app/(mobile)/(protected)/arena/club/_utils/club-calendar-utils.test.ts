import { describe, expect, it } from "vitest";
import {
  ClubActionError,
  clubErrorCode,
  firstFieldError,
  unwrapClubResult,
} from "./club-action-error";
import {
  parseWallTime,
  zonedDateKey,
  zonedInputValues,
  zonedWallTimeToUtc,
} from "./club-calendar-time";
import {
  competitionSuggestions,
  filterFixtures,
  groupFixturesByDay,
  partitionFixtures,
} from "./club-calendar-view";
import { decideClubEntry } from "./club-entry";

const TZ = "Europe/Lisbon";

describe("zonedWallTimeToUtc", () => {
  it("uses UTC+0 in Lisbon winter", () => {
    expect(zonedWallTimeToUtc("2026-12-06", "15:00", TZ)?.toISOString()).toBe(
      "2026-12-06T15:00:00.000Z",
    );
  });

  it("uses UTC+1 in Lisbon summer", () => {
    expect(zonedWallTimeToUtc("2026-07-10", "20:30", TZ)?.toISOString()).toBe(
      "2026-07-10T19:30:00.000Z",
    );
  });

  it("rejects a time skipped by the spring DST jump", () => {
    // 2026-03-29 01:00 → 02:00 in Lisbon.
    expect(zonedWallTimeToUtc("2026-03-29", "01:30", TZ)).toBeNull();
  });

  it("rejects malformed and impossible input", () => {
    expect(zonedWallTimeToUtc("2026-02-30", "10:00", TZ)).toBeNull();
    expect(zonedWallTimeToUtc("06/12/2026", "10:00", TZ)).toBeNull();
    expect(zonedWallTimeToUtc("2026-12-06", "25:00", TZ)).toBeNull();
    expect(zonedWallTimeToUtc("", "", TZ)).toBeNull();
  });

  it("round-trips with zonedInputValues in another zone", () => {
    const instant = zonedWallTimeToUtc(
      "2026-11-01",
      "09:15",
      "America/New_York",
    );
    expect(instant?.toISOString()).toBe("2026-11-01T14:15:00.000Z");
    expect(zonedInputValues(instant as Date, "America/New_York")).toEqual({
      date: "2026-11-01",
      time: "09:15",
    });
  });
});

describe("zonedDateKey", () => {
  it("assigns a late UTC instant to the next Lisbon day in summer", () => {
    expect(zonedDateKey("2026-07-10T23:30:00Z", TZ)).toBe("2026-07-11");
    expect(zonedDateKey("2026-12-10T23:30:00Z", TZ)).toBe("2026-12-10");
  });
});

const fixture = (id: number, startsAt: string, seasonId = 1, teamId = 1) => ({
  id,
  startsAt,
  season: { id: seasonId },
  team: { id: teamId, name: `T${teamId}` },
  competitionName: id % 2 ? "Distrital" : "Taça",
});

describe("calendar view", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  const list = [
    fixture(3, "2026-12-13T15:00:00Z"),
    fixture(1, "2026-11-20T15:00:00Z"),
    fixture(2, "2026-12-06T15:00:00Z", 2),
    fixture(4, "2026-12-06T18:00:00Z", 1, 2),
  ];

  it("partitions upcoming ascending and past descending", () => {
    const { upcoming, past } = partitionFixtures(list, now);
    expect(upcoming.map(f => f.id)).toEqual([2, 4, 3]);
    expect(past.map(f => f.id)).toEqual([1]);
  });

  it("groups consecutive fixtures by Lisbon day", () => {
    const { upcoming } = partitionFixtures(list, now);
    const groups = groupFixturesByDay(upcoming, TZ);
    expect(groups.map(g => [g.dayKey, g.fixtures.map(f => f.id)])).toEqual([
      ["2026-12-06", [2, 4]],
      ["2026-12-13", [3]],
    ]);
  });

  it("filters by season and team", () => {
    expect(
      filterFixtures(list, { seasonId: 1, teamId: null }).map(f => f.id),
    ).toEqual([3, 1, 4]);
    expect(
      filterFixtures(list, { seasonId: 1, teamId: 2 }).map(f => f.id),
    ).toEqual([4]);
  });

  it("suggests competitions by frequency", () => {
    expect(competitionSuggestions(list)).toEqual(["Distrital", "Taça"]);
  });
});

describe("parseWallTime", () => {
  it("returns the instant for a valid date and time", () => {
    const result = parseWallTime("2026-12-06", "15:00", TZ);
    expect("instant" in result && result.instant.toISOString()).toBe(
      "2026-12-06T15:00:00.000Z",
    );
  });

  it("reports the date and the time separately", () => {
    expect(parseWallTime("", "15:00", TZ)).toEqual({ problem: "dateMissing" });
    expect(parseWallTime("2026-02-30", "15:00", TZ)).toEqual({
      problem: "dateInvalid",
    });
    expect(parseWallTime("2026-12-06", "", TZ)).toEqual({
      problem: "timeMissing",
    });
    expect(parseWallTime("2026-12-06", "25:00", TZ)).toEqual({
      problem: "timeInvalid",
    });
  });

  it("flags a local time skipped by the daylight-saving jump", () => {
    expect(parseWallTime("2026-03-29", "01:30", TZ)).toEqual({
      problem: "nonexistent",
    });
  });
});

describe("decideClubEntry", () => {
  const team = { id: 7, name: "Leões", ownerId: "u1", clubId: null };

  it("opens the club that holds the active owned team", () => {
    expect(
      decideClubEntry({
        clubs: [
          { id: 1, name: "Um", role: "admin", ownedTeams: [] },
          { id: 2, name: "Dois", role: "member", ownedTeams: [{ id: 7 }] },
        ],
        activeTeam: team,
        userId: "u1",
      }),
    ).toEqual({ kind: "club", clubId: 2 });
  });

  it("opens the archived club when the active owned team belongs to it", () => {
    expect(
      decideClubEntry({
        clubs: [{ id: 1, name: "Ativo", role: "admin", ownedTeams: [] }],
        archivedClubs: [
          { id: 8, name: "Arquivo", role: "admin", ownedTeams: [{ id: 7 }] },
        ],
        activeTeam: team,
        userId: "u1",
      }),
    ).toEqual({ kind: "club", clubId: 8 });
  });

  it.each([
    "u1",
    "u2",
  ])("does not offer creation or open an unrelated club for a linked team without club access (%s)", userId => {
    expect(
      decideClubEntry({
        clubs: [{ id: 3, name: "Atlético", role: "admin", ownedTeams: [] }],
        activeTeam: { ...team, clubId: 7 },
        userId,
      }),
    ).toEqual({ kind: "none", reason: "noAccess" });
  });

  it("opens the matching club for an athlete even if another membership appears first", () => {
    expect(
      decideClubEntry({
        clubs: [
          { id: 3, name: "Atlético", role: "admin", ownedTeams: [] },
          { id: 7, name: "Bairro", role: "member", ownedTeams: [] },
        ],
        activeTeam: { ...team, clubId: 7 },
        userId: "u2",
      }),
    ).toEqual({ kind: "club", clubId: 7 });
  });

  it("retains read access to the matching archived club without offering creation", () => {
    expect(
      decideClubEntry({
        clubs: [{ id: 8, name: "Ativo", role: "admin", ownedTeams: [] }],
        archivedClubs: [
          { id: 7, name: "Arquivo", role: "member", ownedTeams: [] },
        ],
        activeTeam: { ...team, clubId: 7 },
        userId: "u2",
      }),
    ).toEqual({ kind: "club", clubId: 7 });
  });

  it("offers to create a club for a free owned team", () => {
    expect(
      decideClubEntry({ clubs: [], activeTeam: team, userId: "u1" }),
    ).toEqual({
      kind: "create",
      teamId: 7,
      teamName: "Leões",
      joinableClubs: [],
      myClubs: [],
    });
  });

  it("offers the clubs the owner administers to a free owned team", () => {
    expect(
      decideClubEntry({
        clubs: [
          { id: 3, name: "Atlético", role: "admin", ownedTeams: [{ id: 9 }] },
          { id: 4, name: "Bairro", role: "member", ownedTeams: [] },
        ],
        activeTeam: team,
        userId: "u1",
      }),
    ).toEqual({
      kind: "create",
      teamId: 7,
      teamName: "Leões",
      joinableClubs: [{ id: 3, name: "Atlético" }],
      myClubs: [
        { id: 3, name: "Atlético" },
        { id: 4, name: "Bairro" },
      ],
    });
  });

  it("never redirects an independent team to an unrelated membership", () => {
    expect(
      decideClubEntry({
        clubs: [{ id: 5, name: "Cinco", role: "member", ownedTeams: [] }],
        activeTeam: team,
        userId: "u2",
      }),
    ).toEqual({ kind: "none", reason: "notOwner" });
    expect(
      decideClubEntry({
        clubs: [{ id: 5, name: "Cinco", role: "member", ownedTeams: [] }],
        activeTeam: null,
        userId: "u",
      }),
    ).toEqual({ kind: "none", reason: "noTeam" });
  });

  it("explains why there is nothing to show", () => {
    expect(
      decideClubEntry({ clubs: [], activeTeam: team, userId: "u2" }),
    ).toEqual({ kind: "none", reason: "notOwner" });
    expect(
      decideClubEntry({ clubs: [], activeTeam: null, userId: "u2" }),
    ).toEqual({ kind: "none", reason: "noTeam" });
  });
});

describe("club action errors", () => {
  it("unwraps success and throws typed errors", () => {
    expect(unwrapClubResult({ success: true, data: 1 })).toBe(1);
    let caught: unknown;
    try {
      unwrapClubResult({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          fieldErrors: { name: ["VALIDATION_CLUB_CALENDAR_NAME_TOO_SHORT"] },
        },
      });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(ClubActionError);
    expect(clubErrorCode(caught)).toBe("VALIDATION_ERROR");
    expect(firstFieldError(caught, "name")).toBe(
      "VALIDATION_CLUB_CALENDAR_NAME_TOO_SHORT",
    );
  });

  it("maps unexpected errors to UNKNOWN_ERROR", () => {
    expect(clubErrorCode(new Error("network"))).toBe("UNKNOWN_ERROR");
    expect(clubErrorCode(null)).toBeNull();
  });
});
