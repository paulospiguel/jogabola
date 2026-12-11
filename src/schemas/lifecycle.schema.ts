import { z } from "zod";

export const teamIdScopeSchema = z.object({
  teamId: z.number().int().positive(),
});

export const updateTeamProfileSchema = z.object({
  teamId: z.number().int().positive(),
  name: z.string().trim().min(2).max(80),
  location: z.string().trim().max(120).optional().nullable(),
  description: z.string().trim().max(400).optional().nullable(),
  category: z.string().trim().max(60).optional().nullable(),
  categoryIds: z.array(z.number().int().positive()).max(15).optional(),
  homeGround: z.string().trim().max(120).optional().nullable(),
});

export const deleteTeamPermanentlySchema = z.object({
  teamId: z.number().int().positive(),
  confirmName: z.string().trim().min(1),
});

export const clubIdScopeSchema = z.object({
  clubId: z.number().int().positive(),
});

export const updateClubProfileSchema = z.object({
  clubId: z.number().int().positive(),
  name: z.string().trim().min(2).max(80),
});

export const deleteClubPermanentlySchema = z.object({
  clubId: z.number().int().positive(),
  confirmName: z.string().trim().min(1),
});

export const requestClubTransferSchema = z
  .object({
    clubId: z.number().int().positive(),
    confirmClubName: z.string().trim().min(1),
    toUserId: z.string().trim().min(1).optional(),
    toEmail: z.string().trim().email().optional(),
  })
  .refine(data => Boolean(data.toUserId) !== Boolean(data.toEmail), {
    message: "Provide either toUserId or toEmail",
  });

export const clubTransferIdSchema = z.object({
  transferId: z.number().int().positive(),
});

export const clubTransferTokenSchema = z.object({
  token: z.string().trim().min(16),
});

export type TeamIdScopeInput = z.infer<typeof teamIdScopeSchema>;
export type UpdateTeamProfileInput = z.infer<typeof updateTeamProfileSchema>;
export type DeleteTeamPermanentlyInput = z.infer<
  typeof deleteTeamPermanentlySchema
>;
export type ClubIdScopeInput = z.infer<typeof clubIdScopeSchema>;
export type UpdateClubProfileInput = z.infer<typeof updateClubProfileSchema>;
export type DeleteClubPermanentlyInput = z.infer<
  typeof deleteClubPermanentlySchema
>;
