"use server";

import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import {
  TEAM_DISCOVERY_DEFAULT_ATHLETE_RADIUS_KM,
  TEAM_DISCOVERY_DEFAULT_MATCH_RADIUS_KM,
  teamCategories,
  teamCategoryAssignments,
  teamDiscoverySettings,
  teams,
} from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import { getPresignedUploadUrl, getR2PublicUrl } from "@/lib/s3";
import { classifyErrorSafely } from "@/lib/safe-error";
import {
  getTeamAccess,
  isStaffOrOwner,
  isTeamArchived,
  isTeamOwner,
} from "@/lib/team-authz";
import { normalizeCategoryName, toCategorySlug } from "@/lib/team-categories";
import {
  createTeamCategorySchema,
  requestTeamLogoUploadUrlSchema,
  TEAM_LOGO_ALLOWED_TYPES,
  TEAM_LOGO_MAX_SIZE_BYTES,
  updateTeamDiscoverySettingsSchema,
  updateTeamLogoSchema,
  updateTeamSettingsSchema,
} from "@/schemas/team-settings.schema";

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

export interface TeamSettingsPayload {
  team: {
    id: number;
    name: string;
    slug: string;
    location: string;
    homeGround: string;
    description: string;
    logoUrl: string | null;
  };
  categories: TeamCategoryOption[];
  selectedCategoryIds: number[];
  discovery: TeamDiscoveryConfig;
  viewerIsOwner: boolean;
}

const DEFAULT_DISCOVERY_CONFIG: TeamDiscoveryConfig = {
  discoverableForMatches: false,
  discoverableForCompetitions: false,
  matchSearchRadiusKm: TEAM_DISCOVERY_DEFAULT_MATCH_RADIUS_KM,
  allowMatchInvites: true,
  acceptMatchRequests: true,
  discoverableForAthletes: false,
  athleteSearchRadiusKm: TEAM_DISCOVERY_DEFAULT_ATHLETE_RADIUS_KM,
  acceptAthleteRequests: true,
};

const ALLOWED_LOGO_TYPES: ReadonlySet<string> = new Set(
  TEAM_LOGO_ALLOWED_TYPES,
);

const LOGO_EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function normalizeImageContentType(contentType: string) {
  const normalized = contentType.trim().toLowerCase();
  return normalized === "image/jpg" ? "image/jpeg" : normalized;
}

function isSafeTeamLogoUrl(url: string, teamId: number): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  const configuredBase = process.env.R2_PUBLIC_URL?.trim().replace(/\/+$/, "");
  if (configuredBase) {
    return url.startsWith(`${configuredBase}/team-logos/${teamId}/`);
  }

  return parsed.protocol === "https:";
}

function revalidateTeamSettingsPaths() {
  revalidatePath("/arena", "layout");
  revalidatePath("/arena/team");
  revalidatePath("/arena/profile");
}

export const listTeamCategories = withAuthAction(
  z.object({}).optional(),
  async () => {
    const categories = await db
      .select({
        id: teamCategories.id,
        slug: teamCategories.slug,
        name: teamCategories.name,
        isDefault: teamCategories.isDefault,
        sortOrder: teamCategories.sortOrder,
      })
      .from(teamCategories)
      .orderBy(asc(teamCategories.sortOrder), asc(teamCategories.name));

    return { success: true as const, data: categories };
  },
);

export const createTeamCategory = withAuthAction(
  createTeamCategorySchema,
  async (_user, data) => {
    const normalizedName = normalizeCategoryName(data.name);
    if (normalizedName.length < 2) {
      return {
        success: false,
        error: { code: "VALIDATION_CATEGORY_NAME_TOO_SHORT" },
      };
    }

    const [existing] = await db
      .select({
        id: teamCategories.id,
        slug: teamCategories.slug,
        name: teamCategories.name,
        isDefault: teamCategories.isDefault,
        sortOrder: teamCategories.sortOrder,
      })
      .from(teamCategories)
      .where(sql`lower(${teamCategories.name}) = lower(${normalizedName})`)
      .limit(1);

    if (existing) {
      return { success: true as const, data: existing };
    }

    const baseSlug = toCategorySlug(normalizedName) || "category";
    const [slugConflict] = await db
      .select({ id: teamCategories.id })
      .from(teamCategories)
      .where(eq(teamCategories.slug, baseSlug))
      .limit(1);

    const slug = slugConflict
      ? `${baseSlug}-${randomUUID().slice(0, 6)}`
      : baseSlug;

    const [created] = await db
      .insert(teamCategories)
      .values({
        slug,
        name: normalizedName,
        isDefault: false,
        sortOrder: 100,
      })
      .returning({
        id: teamCategories.id,
        slug: teamCategories.slug,
        name: teamCategories.name,
        isDefault: teamCategories.isDefault,
        sortOrder: teamCategories.sortOrder,
      });

    return { success: true as const, data: created };
  },
);

export const getTeamSettings = withAuthAction(
  z.object({ teamId: z.number().int().positive() }),
  async (user, { teamId }) => {
    const access = await getTeamAccess(user.id, teamId);
    if (!isStaffOrOwner(access)) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }

    const [teamRow, categories, assignments, discoveryRow] = await Promise.all([
      db
        .select({
          id: teams.id,
          name: teams.name,
          slug: teams.slug,
          location: teams.location,
          homeGround: teams.homeGround,
          description: teams.description,
          logoUrl: teams.logoUrl,
        })
        .from(teams)
        .where(eq(teams.id, teamId))
        .limit(1)
        .then(rows => rows[0] ?? null),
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
      db.query.teamDiscoverySettings.findFirst({
        where: eq(teamDiscoverySettings.teamId, teamId),
      }),
    ]);

    if (!teamRow) {
      return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    }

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
      : { ...DEFAULT_DISCOVERY_CONFIG };

    const payload: TeamSettingsPayload = {
      team: {
        id: teamRow.id,
        name: teamRow.name,
        slug: teamRow.slug,
        location: teamRow.location ?? "",
        homeGround: teamRow.homeGround ?? "",
        description: teamRow.description ?? "",
        logoUrl: teamRow.logoUrl ?? null,
      },
      categories,
      selectedCategoryIds: assignments.map(row => row.categoryId),
      discovery,
      viewerIsOwner: access.isOwner,
    };

    return { success: true as const, data: payload };
  },
);

export const updateTeamSettings = withAuthAction(
  updateTeamSettingsSchema,
  async (user, data) => {
    if (!(await isTeamOwner(user.id, data.teamId))) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (await isTeamArchived(data.teamId)) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    const trimmedName = data.name.trim();
    const [duplicateName] = await db
      .select({ id: teams.id })
      .from(teams)
      .where(and(eq(teams.name, trimmedName), ne(teams.id, data.teamId)))
      .limit(1);

    if (duplicateName) {
      return { success: false, error: { code: "TEAM_NAME_ALREADY_EXISTS" } };
    }

    const uniqueCategoryIds = Array.from(new Set(data.categoryIds));
    const matchedCategories = uniqueCategoryIds.length
      ? await db
          .select({
            id: teamCategories.id,
            name: teamCategories.name,
            sortOrder: teamCategories.sortOrder,
          })
          .from(teamCategories)
          .where(inArray(teamCategories.id, uniqueCategoryIds))
          .orderBy(asc(teamCategories.sortOrder), asc(teamCategories.name))
      : [];

    if (matchedCategories.length !== uniqueCategoryIds.length) {
      return { success: false, error: { code: "INVALID_CATEGORY" } };
    }

    const legacyCategorySummary = matchedCategories.length
      ? matchedCategories.map(c => c.name).join(", ")
      : null;

    const now = new Date();
    const discoveryValues: TeamDiscoveryConfig = {
      discoverableForMatches: data.discoverableForMatches,
      discoverableForCompetitions: data.discoverableForCompetitions,
      matchSearchRadiusKm: data.matchSearchRadiusKm,
      allowMatchInvites: data.allowMatchInvites,
      acceptMatchRequests: data.acceptMatchRequests,
      discoverableForAthletes: data.discoverableForAthletes,
      athleteSearchRadiusKm: data.athleteSearchRadiusKm,
      acceptAthleteRequests: data.acceptAthleteRequests,
    };

    const [updatedTeam] = await db.transaction(async tx => {
      const updated = await tx
        .update(teams)
        .set({
          name: trimmedName,
          location: data.location.trim() || null,
          homeGround: data.homeGround.trim() || null,
          description: data.description.trim() || null,
          category: legacyCategorySummary,
          updatedAt: now,
        })
        .where(eq(teams.id, data.teamId))
        .returning({
          id: teams.id,
          name: teams.name,
          slug: teams.slug,
          location: teams.location,
          homeGround: teams.homeGround,
          description: teams.description,
          logoUrl: teams.logoUrl,
        });

      await tx
        .delete(teamCategoryAssignments)
        .where(eq(teamCategoryAssignments.teamId, data.teamId));

      if (uniqueCategoryIds.length > 0) {
        await tx.insert(teamCategoryAssignments).values(
          uniqueCategoryIds.map(categoryId => ({
            teamId: data.teamId,
            categoryId,
          })),
        );
      }

      await tx
        .insert(teamDiscoverySettings)
        .values({
          teamId: data.teamId,
          ...discoveryValues,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: teamDiscoverySettings.teamId,
          set: {
            ...discoveryValues,
            updatedAt: now,
          },
        });

      return updated;
    });

    if (!updatedTeam) {
      return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    }

    revalidateTeamSettingsPaths();

    return {
      success: true as const,
      data: {
        team: {
          id: updatedTeam.id,
          name: updatedTeam.name,
          slug: updatedTeam.slug,
          location: updatedTeam.location ?? "",
          homeGround: updatedTeam.homeGround ?? "",
          description: updatedTeam.description ?? "",
          logoUrl: updatedTeam.logoUrl ?? null,
        },
        selectedCategoryIds: uniqueCategoryIds,
        discovery: discoveryValues,
      },
    };
  },
);

export const updateTeamDiscoverySettings = withAuthAction(
  updateTeamDiscoverySettingsSchema,
  async (user, data) => {
    if (!(await isTeamOwner(user.id, data.teamId))) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (await isTeamArchived(data.teamId)) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    const now = new Date();
    const discoveryValues: TeamDiscoveryConfig = {
      discoverableForMatches: data.discoverableForMatches,
      discoverableForCompetitions: data.discoverableForCompetitions,
      matchSearchRadiusKm: data.matchSearchRadiusKm,
      allowMatchInvites: data.allowMatchInvites,
      acceptMatchRequests: data.acceptMatchRequests,
      discoverableForAthletes: data.discoverableForAthletes,
      athleteSearchRadiusKm: data.athleteSearchRadiusKm,
      acceptAthleteRequests: data.acceptAthleteRequests,
    };

    await db
      .insert(teamDiscoverySettings)
      .values({
        teamId: data.teamId,
        ...discoveryValues,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: teamDiscoverySettings.teamId,
        set: {
          ...discoveryValues,
          updatedAt: now,
        },
      });

    revalidateTeamSettingsPaths();
    return { success: true as const, data: discoveryValues };
  },
);

export const requestTeamLogoUploadUrl = withAuthAction(
  requestTeamLogoUploadUrlSchema,
  async (user, data) => {
    if (!(await isTeamOwner(user.id, data.teamId))) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (await isTeamArchived(data.teamId)) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    const contentType = normalizeImageContentType(data.contentType);
    if (!ALLOWED_LOGO_TYPES.has(contentType)) {
      return { success: false, error: { code: "INVALID_FILE_TYPE" } };
    }

    if (data.sizeBytes > TEAM_LOGO_MAX_SIZE_BYTES) {
      return { success: false, error: { code: "FILE_TOO_LARGE" } };
    }

    const ext = LOGO_EXT_BY_TYPE[contentType] ?? "png";
    const key = `team-logos/${data.teamId}/${randomUUID()}.${ext}`;

    try {
      const uploadUrl = await getPresignedUploadUrl(key, contentType);
      const publicUrl = getR2PublicUrl(key);

      return {
        success: true as const,
        data: {
          uploadUrl,
          publicUrl,
          key,
          headers: { "Content-Type": contentType },
        },
      };
    } catch (error) {
      console.error(
        "teamSettings:requestTeamLogoUploadUrl failed",
        classifyErrorSafely(error),
      );
      return { success: false, error: { code: "PRESIGNED_URL_ERROR" } };
    }
  },
);

export const updateTeamLogo = withAuthAction(
  updateTeamLogoSchema,
  async (user, { teamId, logoUrl }) => {
    if (!(await isTeamOwner(user.id, teamId))) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (await isTeamArchived(teamId)) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    if (logoUrl !== null && !isSafeTeamLogoUrl(logoUrl, teamId)) {
      return { success: false, error: { code: "INVALID_LOGO_URL" } };
    }

    const [updated] = await db
      .update(teams)
      .set({ logoUrl, updatedAt: new Date() })
      .where(eq(teams.id, teamId))
      .returning({ id: teams.id, logoUrl: teams.logoUrl });

    if (!updated) {
      return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    }

    revalidateTeamSettingsPaths();

    return { success: true as const, data: updated };
  },
);
