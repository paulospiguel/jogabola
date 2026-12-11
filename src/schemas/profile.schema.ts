import { z } from "zod";

export const PREFERRED_FEET = ["right", "left", "both"] as const;
export type PreferredFoot = (typeof PREFERRED_FEET)[number];

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, {
    message: "VALIDATION_NAME_TOO_SHORT",
  }),
  image: z
    .string()
    .trim()
    .max(300_000, { message: "VALIDATION_IMAGE_URL_INVALID" })
    .refine(
      val =>
        val.startsWith("https://") ||
        val.startsWith("http://") ||
        val.startsWith("/") ||
        val.startsWith("data:image/"),
      { message: "VALIDATION_IMAGE_URL_INVALID" },
    )
    .nullable()
    .optional(),
  phone: z.string().trim().max(32).optional(),
  bio: z.string().trim().max(200).optional(),
  nationality: z
    .string()
    .trim()
    .regex(/^[a-zA-Z]{2}$/)
    .optional()
    .or(z.literal("")),
  birthDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("")),
  preferredFoot: z.enum(PREFERRED_FEET).optional().or(z.literal("")),
  shirtNumber: z.number().int().min(1).max(99).nullable().optional(),
});

export const requestAvatarUploadSchema = z.object({
  contentType: z.string().trim().min(1),
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(2 * 1024 * 1024),
});
