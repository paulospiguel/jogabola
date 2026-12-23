import { z } from "zod";
import {
  CAREER_MIN_YEAR,
  isValidHandle,
  normalizeInstagram,
  normalizeTikTok,
  normalizeWebsite,
  normalizeX,
  normalizeYouTube,
} from "@/lib/player-profile";
import { isSafeProfileImageInput } from "@/schemas/profile.schema";

export const publicProfileSettingsSchema = z.object({
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .refine(isValidHandle, { message: "INVALID_HANDLE" }),
  isPublic: z.boolean(),
  city: z.string().trim().max(60),
  instagram: z
    .string()
    .max(100)
    .refine(value => normalizeInstagram(value) !== null, {
      message: "INVALID_INSTAGRAM",
    }),
  tiktok: z
    .string()
    .max(100)
    .refine(value => normalizeTikTok(value) !== null, {
      message: "INVALID_SOCIAL",
    })
    .optional(),
  youtube: z
    .string()
    .max(100)
    .refine(value => normalizeYouTube(value) !== null, {
      message: "INVALID_SOCIAL",
    })
    .optional(),
  x: z
    .string()
    .max(100)
    .refine(value => normalizeX(value) !== null, {
      message: "INVALID_SOCIAL",
    })
    .optional(),
  website: z
    .string()
    .max(200)
    .refine(
      value => {
        const normalized = normalizeWebsite(value);
        return normalized !== null && normalized.length <= 200;
      },
      {
        message: "INVALID_SOCIAL",
      },
    )
    .optional(),
  bio: z.string().trim().max(200).optional(),
  nationality: z
    .string()
    .trim()
    .regex(/^[a-zA-Z]{2}$/)
    .optional()
    .or(z.literal("")),
  image: z
    .string()
    .trim()
    .max(300_000, { message: "VALIDATION_IMAGE_URL_INVALID" })
    .refine(isSafeProfileImageInput, {
      message: "VALIDATION_IMAGE_URL_INVALID",
    })
    .nullable()
    .optional(),
  openToTeams: z.boolean(),
  showVerifiedHistory: z.boolean(),
});

export type PublicProfileSettingsInput = z.infer<
  typeof publicProfileSettingsSchema
>;

const year = z
  .number()
  .int()
  .min(CAREER_MIN_YEAR)
  .refine(value => value <= new Date().getFullYear());

export const careerEntrySchema = z
  .object({
    teamName: z.string().trim().min(2).max(60),
    startYear: year,
    endYear: year.nullable(),
  })
  .refine(data => data.endYear === null || data.endYear >= data.startYear, {
    message: "INVALID_YEARS",
    path: ["endYear"],
  });

export const careerEntryIdSchema = z.object({
  id: z.number().int().positive(),
});

export const followPlayerSchema = z.object({
  handle: z.string().trim().toLowerCase().refine(isValidHandle),
  follow: z.boolean(),
});
