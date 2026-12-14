import { z } from "zod";

export const EVENT_COVER_MAX_SIZE_BYTES = 5 * 1024 * 1024;
export const EVENT_COVER_ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const requestEventCoverUploadUrlSchema = z.object({
  teamId: z.number().int().positive().optional(),
  contentType: z.string().min(1),
  sizeBytes: z.number().int().positive(),
});

export type RequestEventCoverUploadUrlInput = z.infer<
  typeof requestEventCoverUploadUrlSchema
>;
