import { z } from "zod";
import {
  CAREER_MIN_YEAR,
  isValidHandle,
  normalizeInstagram,
} from "@/lib/player-profile";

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
