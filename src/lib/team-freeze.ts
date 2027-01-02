export type FreezableTeam = {
  id: number;
  frozen: boolean;
  /** Latest event or, failing that, creation time. Decides who stays active. */
  lastActivityAt: Date;
};

export type FreezePlan = { freeze: number[]; unfreeze: number[] };

/**
 * Teams above the plan limit become read-only, never deleted. The owner's
 * earlier choice is kept: only the surplus is frozen, least recent activity
 * first. If the limit grows, the most recently active frozen teams wake up.
 */
export function planTeamFreeze(
  teams: readonly FreezableTeam[],
  limit: number,
): FreezePlan {
  const byRecency = (a: FreezableTeam, b: FreezableTeam) =>
    b.lastActivityAt.getTime() - a.lastActivityAt.getTime() || a.id - b.id;
  const active = teams.filter(team => !team.frozen).sort(byRecency);
  const frozen = teams.filter(team => team.frozen).sort(byRecency);

  if (active.length > limit) {
    return {
      freeze: active.slice(Math.max(limit, 0)).map(team => team.id),
      unfreeze: [],
    };
  }
  return {
    freeze: [],
    unfreeze: frozen.slice(0, limit - active.length).map(team => team.id),
  };
}
