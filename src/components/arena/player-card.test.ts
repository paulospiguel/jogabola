import { describe, expect, it } from "vitest";
import {
  type ArenaPlayerCardData,
  isGoldLeadershipCard,
  resolvePlayerTier,
} from "./player-card";

const basePlayer: ArenaPlayerCardData = {
  id: "player-1",
  name: "Tiago Mendes",
  role: "player",
  position: "FWD",
  status: "confirmed",
  isTeamOwner: false,
  staffTitle: null,
};

describe("ArenaPlayerCard leadership gold border", () => {
  it("applies the gold tier to a team owner who is also a player, overriding position tier", () => {
    const ownerPlayer: ArenaPlayerCardData = {
      ...basePlayer,
      position: "MID",
      isTeamOwner: true,
    };

    expect(isGoldLeadershipCard(ownerPlayer)).toBe(true);
    expect(resolvePlayerTier(ownerPlayer)).toBe("jb-tier-highlight");
  });

  it("applies the gold tier to a staff member who is also a player, overriding position tier", () => {
    const staffPlayer: ArenaPlayerCardData = {
      ...basePlayer,
      position: "GK",
      staffTitle: "coach",
    };

    expect(isGoldLeadershipCard(staffPlayer)).toBe(true);
    expect(resolvePlayerTier(staffPlayer)).toBe("jb-tier-highlight");
  });

  it("keeps the position tier for regular squad players", () => {
    expect(isGoldLeadershipCard(basePlayer)).toBe(false);
    expect(resolvePlayerTier(basePlayer)).toBe("jb-tier-danger");
  });
});
