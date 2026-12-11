import { asc, eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type * as schema from "@/db/schema";
import {
  TEAM_DISCOVERY_DEFAULT_ATHLETE_RADIUS_KM,
  TEAM_DISCOVERY_DEFAULT_MATCH_RADIUS_KM,
  teamCategories,
  teamCategoryAssignments,
  teamDiscoverySettings,
} from "@/db/schema";

export interface TeamCategoryOption {
  id: number;
  slug: string;
  name: string;
  isDefault: boolean;
  sortOrder: number;
}

export interface TeamDiscoveryConfig {
  discoverableForMatches: boolean;
  discoverableForCompetitions: boolean;
  matchSearchRadiusKm: number;
  allowMatchInvites: boolean;
  acceptMatchRequests: boolean;
  discoverableForAthletes: boolean;
  athleteSearchRadiusKm: number;
  acceptAthleteRequests: boolean;
}

export const DEFAULT_TEAM_DISCOVERY_CONFIG: TeamDiscoveryConfig = {
  discoverableForMatches: false,
  discoverableForCompetitions: false,
  matchSearchRadiusKm: TEAM_DISCOVERY_DEFAULT_MATCH_RADIUS_KM,
  allowMatchInvites: true,
  acceptMatchRequests: true,
  discoverableForAthletes: false,
  athleteSearchRadiusKm: TEAM_DISCOVERY_DEFAULT_ATHLETE_RADIUS_KM,
  acceptAthleteRequests: true,
};

export async function loadTeamCategoriesAndDiscovery(
  db: PostgresJsDatabase<typeof schema>,
  teamId: number,
): Promise<{
  categories: TeamCategoryOption[];
  selectedCategoryIds: number[];
  discovery: TeamDiscoveryConfig;
}> {
  const [categories, assignments, discoveryRows] = await Promise.all([
    db
      .select({
        id: teamCategories.id,
        slug: teamCategories.slug,
        name: teamCategories.name,
        isDefault: teamCategories.isDefault,
        sortOrder: teamCategories.sortOrder,
      })
      .from(teamCategories)
      .orderBy(asc(teamCategories.sortOrder), asc(teamCategories.name)),
    db
      .select({ categoryId: teamCategoryAssignments.categoryId })
      .from(teamCategoryAssignments)
      .where(eq(teamCategoryAssignments.teamId, teamId)),
    db
      .select()
      .from(teamDiscoverySettings)
      .where(eq(teamDiscoverySettings.teamId, teamId))
      .limit(1),
  ]);

  const discoveryRow = discoveryRows[0];
  const discovery: TeamDiscoveryConfig = discoveryRow
    ? {
        discoverableForMatches: discoveryRow.discoverableForMatches,
        discoverableForCompetitions: discoveryRow.discoverableForCompetitions,
        matchSearchRadiusKm: discoveryRow.matchSearchRadiusKm,
        allowMatchInvites: discoveryRow.allowMatchInvites,
        acceptMatchRequests: discoveryRow.acceptMatchRequests,
        discoverableForAthletes: discoveryRow.discoverableForAthletes,
        athleteSearchRadiusKm: discoveryRow.athleteSearchRadiusKm,
        acceptAthleteRequests: discoveryRow.acceptAthleteRequests,
      }
    : { ...DEFAULT_TEAM_DISCOVERY_CONFIG };

  return {
    categories,
    selectedCategoryIds: assignments.map(row => row.categoryId),
    discovery,
  };
}
