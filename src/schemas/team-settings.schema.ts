import { z } from "zod";
import {
  TEAM_DISCOVERY_MAX_RADIUS_KM,
  TEAM_DISCOVERY_MIN_RADIUS_KM,
} from "@/db/schema/team-discovery-settings";

export const TEAM_LOGO_MAX_SIZE_BYTES = 2 * 1024 * 1024;
export const TEAM_LOGO_ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const radiusSchema = z
  .number()
  .int()
  .min(TEAM_DISCOVERY_MIN_RADIUS_KM, { message: "VALIDATION_RADIUS_RANGE" })
  .max(TEAM_DISCOVERY_MAX_RADIUS_KM, { message: "VALIDATION_RADIUS_RANGE" });

export const updateTeamSettingsSchema = z.object({
  teamId: z.number().int().positive(),
  name: z
    .string()
    .trim()
    .min(2, { message: "VALIDATION_TEAM_NAME_TOO_SHORT" })
    .max(80, { message: "VALIDATION_TEAM_NAME_TOO_LONG" }),
  location: z.string().trim().max(120).optional().default(""),
  homeGround: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().max(500).optional().default(""),
  categoryIds: z.array(z.number().int().positive()).max(15).default([]),
  discoverableForMatches: z.boolean(),
  discoverableForCompetitions: z.boolean(),
  matchSearchRadiusKm: radiusSchema,
  allowMatchInvites: z.boolean(),
  acceptMatchRequests: z.boolean(),
  discoverableForAthletes: z.boolean(),
  athleteSearchRadiusKm: radiusSchema,
  acceptAthleteRequests: z.boolean(),
});

export const updateTeamDiscoverySettingsSchema = z.object({
  teamId: z.number().int().positive(),
  discoverableForMatches: z.boolean(),
  discoverableForCompetitions: z.boolean(),
  matchSearchRadiusKm: radiusSchema,
  allowMatchInvites: z.boolean(),
  acceptMatchRequests: z.boolean(),
  discoverableForAthletes: z.boolean(),
  athleteSearchRadiusKm: radiusSchema,
  acceptAthleteRequests: z.boolean(),
});

export const requestTeamLogoUploadUrlSchema = z.object({
  teamId: z.number().int().positive(),
  contentType: z.string().min(1),
  sizeBytes: z.number().int().positive(),
});

export const updateTeamLogoSchema = z.object({
  teamId: z.number().int().positive(),
  logoUrl: z.string().trim().min(1).max(2048).nullable(),
});

export const createTeamCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "VALIDATION_CATEGORY_NAME_TOO_SHORT" })
    .max(40, { message: "VALIDATION_CATEGORY_NAME_TOO_LONG" }),
});

export type UpdateTeamSettingsInput = z.infer<typeof updateTeamSettingsSchema>;
export type UpdateTeamDiscoverySettingsInput = z.infer<
  typeof updateTeamDiscoverySettingsSchema
>;
export type RequestTeamLogoUploadUrlInput = z.infer<
  typeof requestTeamLogoUploadUrlSchema
>;
export type UpdateTeamLogoInput = z.infer<typeof updateTeamLogoSchema>;
export type CreateTeamCategoryInput = z.infer<typeof createTeamCategorySchema>;
