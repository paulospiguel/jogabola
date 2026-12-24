"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  acceptMembershipInvitation,
  listOpenInvitations,
  revokeMembershipInvitation,
} from "@/db/queries/team-membership-invitations";
import { withAuthAction } from "@/lib/action-helpers";
import { sendTeamInvitation } from "@/lib/send-team-invitation";
import { STAFF_TITLES } from "@/lib/staff-permissions";

export const inviteTeamStaff = withAuthAction(
  z.object({
    teamId: z.number().int().positive(),
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    title: z.enum(STAFF_TITLES),
    joinRoster: z.boolean(),
  }),
  async (user, input) =>
    sendTeamInvitation(user.id, { kind: "staff", ...input }),
);

export const acceptTeamInvitation = withAuthAction(
  z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/u) }),
  async (user, { token }) => {
    const result = await acceptMembershipInvitation(token, user.id);
    if (result.success) revalidatePath("/arena", "layout");
    return result;
  },
);

export const getOpenTeamInvitations = withAuthAction(
  z.object({
    teamId: z.number().int().positive(),
    kind: z.enum(["staff", "roster"]),
  }),
  async (user, { teamId, kind }) => listOpenInvitations(user.id, teamId, kind),
);

export const revokeTeamInvitation = withAuthAction(
  z.object({ invitationId: z.string().uuid() }),
  async (user, { invitationId }) =>
    revokeMembershipInvitation(user.id, invitationId),
);
