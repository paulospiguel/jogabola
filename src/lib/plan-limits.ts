import {
  PLAN_LIMITS as CANONICAL_PLAN_LIMITS,
  type PlanTier,
} from "@/constants/plans";

export type { PlanTier };

type LegacyPlanTier = "BASE" | "PRO" | "ELITE" | "elite";
type RawPlanTier = PlanTier | LegacyPlanTier | string | null | undefined;

const PLAN_TIER_ALIASES: Record<string, PlanTier> = {
  BASE: "free",
  FREE: "free",
  BASIC: "basic",
  AMATEUR: "amateur",
  PRO: "pro",
  ELITE: "champion",
  CHAMPION: "champion",
  base: "free",
  free: "free",
  basic: "basic",
  amateur: "amateur",
  pro: "pro",
  elite: "champion",
  champion: "champion",
};

export function normalizePlanTier(planTier: RawPlanTier): PlanTier {
  const key = String(planTier ?? "free").trim();
  return (
    PLAN_TIER_ALIASES[key] ?? PLAN_TIER_ALIASES[key.toLowerCase()] ?? "free"
  );
}

export function canCreateTeam(
  planTier: RawPlanTier,
  currentTeamCount: number,
): boolean {
  const normalizedPlanTier = normalizePlanTier(planTier);

  return currentTeamCount < CANONICAL_PLAN_LIMITS[normalizedPlanTier].maxTeams;
}

export function canAddPlayerToTeam(
  planTier: RawPlanTier,
  currentAthleteCount: number,
): boolean {
  const normalizedPlanTier = normalizePlanTier(planTier);

  return (
    currentAthleteCount <
    CANONICAL_PLAN_LIMITS[normalizedPlanTier].maxPlayersPerTeam
  );
}

/** Calendar month of an event start, in UTC (`YYYY-MM`). */
export function monthKey(date: Date): string {
  return date.toISOString().slice(0, 7);
}

/**
 * Monthly events are counted per plan holder by the month each event starts.
 * Returns the first month that `newStarts` would push past the plan limit,
 * or `null` when every month stays within it.
 */
export function findEventLimitOverflow(
  planTier: RawPlanTier,
  existingStarts: readonly Date[],
  newStarts: readonly Date[],
): string | null {
  const limit =
    CANONICAL_PLAN_LIMITS[normalizePlanTier(planTier)].maxEventsPerMonth;
  const counts = new Map<string, number>();

  for (const start of existingStarts) {
    const key = monthKey(start);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const months = [...new Set(newStarts.map(monthKey))].sort();
  for (const start of newStarts) {
    const key = monthKey(start);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return months.find(key => (counts.get(key) ?? 0) > limit) ?? null;
}
