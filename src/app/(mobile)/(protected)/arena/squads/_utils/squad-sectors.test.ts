import { describe, expect, it } from "vitest";
import type { SquadPlayer } from "@/hooks/use-squad";
import {
  filterSquad,
  groupPlayersBySector,
  noFilters,
  summarizeSquadVerification,
} from "./squad-sectors";

function makePlayer(overrides: Partial<SquadPlayer>): SquadPlayer {
  return {
    id: "p1",
    name: "Jogador",
    role: "player",
    status: "confirmed",
    goals: null,
    assists: null,
    rating: null,
    games: null,
    selfRating: null,
    ...overrides,
  };
}

describe("groupPlayersBySector", () => {
  it("groups players in tactical order GK -> DEF -> MID -> FWD -> OTHER and omits empty sectors", () => {
    const players = [
      makePlayer({ id: "a", name: "André", position: "FWD" }),
      makePlayer({ id: "d", name: "Diogo", position: "GK" }),
      makePlayer({ id: "u", name: "Sem Posição", position: null }),
      makePlayer({ id: "r", name: "Rúben", position: "MID" }),
    ];

    const groups = groupPlayersBySector(players);
    expect(groups.map(g => g.key)).toEqual(["GK", "MID", "FWD", "OTHER"]);
    expect(groups[0]?.players.map(p => p.id)).toEqual(["d"]);
    expect(groups[1]?.players.map(p => p.id)).toEqual(["r"]);
    expect(groups[2]?.players.map(p => p.id)).toEqual(["a"]);
    expect(groups[3]?.players.map(p => p.id)).toEqual(["u"]);
  });
});

describe("summarizeSquadVerification", () => {
  it("counts total, verified, and pending athletes accurately", () => {
    const players = [
      makePlayer({ id: "1", isVerified: true }),
      makePlayer({ id: "2", isVerified: true }),
      makePlayer({ id: "3", isVerified: false }),
      makePlayer({ id: "4" }),
    ];

    expect(summarizeSquadVerification(players)).toEqual({
      total: 4,
      verified: 2,
      pending: 2,
    });
  });
});
describe("squad filters", () => {
  const players = [
    makePlayer({
      name: "Inês",
      position: "CB",
      isVerified: true,
      shirtNumber: 12,
    }),
    makePlayer({ name: "Rui", position: "FW", email: "private@example.test" }),
    makePlayer({ name: "Leo" }),
  ];
  it("combines legacy positions with email verification, search and missing data", () => {
    expect(
      filterSquad(
        players,
        " ines ",
        { position: "DEF", verification: "verified" },
        false,
      ),
    ).toEqual([players[0]]);
    expect(
      filterSquad(
        players,
        "",
        { position: "FWD", verification: "pending" },
        false,
      ),
    ).toEqual([players[1]]);
    expect(
      filterSquad(
        players,
        "",
        { position: "OTHER", verification: "pending" },
        true,
      ),
    ).toEqual([players[2]]);
    expect(filterSquad(players, "12", noFilters, false)).toEqual([players[0]]);
  });
  it("does not let readers search for contact data", () => {
    expect(filterSquad(players, "private", noFilters, false)).toEqual([]);
    expect(filterSquad(players, "private", noFilters, true)).toEqual([
      players[1],
    ]);
  });
});
