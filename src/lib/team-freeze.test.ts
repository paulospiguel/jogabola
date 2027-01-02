import { describe, expect, it } from "vitest";
import { type FreezableTeam, planTeamFreeze } from "./team-freeze";

const team = (id: number, day: number, frozen = false): FreezableTeam => ({
  id,
  frozen,
  lastActivityAt: new Date(Date.UTC(2027, 0, day)),
});

describe("planTeamFreeze", () => {
  it("does nothing while within the limit", () => {
    expect(planTeamFreeze([team(1, 1), team(2, 2)], 3)).toEqual({
      freeze: [],
      unfreeze: [],
    });
  });

  it("freezes the least recently active surplus", () => {
    const plan = planTeamFreeze(
      [team(1, 1), team(2, 5), team(3, 3), team(4, 4)],
      2,
    );
    expect(plan.freeze.sort()).toEqual([1, 3]);
    expect(plan.unfreeze).toEqual([]);
  });

  it("keeps the owner's choice of active teams", () => {
    const plan = planTeamFreeze([team(1, 1), team(2, 9, true), team(3, 2)], 2);
    expect(plan).toEqual({ freeze: [], unfreeze: [] });
  });

  it("unfreezes the most recent frozen teams when the limit grows", () => {
    const plan = planTeamFreeze(
      [team(1, 1), team(2, 2, true), team(3, 7, true)],
      2,
    );
    expect(plan).toEqual({ freeze: [], unfreeze: [3] });
  });

  it("freezes everything when the limit is zero", () => {
    expect(planTeamFreeze([team(1, 1)], 0).freeze).toEqual([1]);
  });
});
