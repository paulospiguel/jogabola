"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import * as teamLifecycle from "@/db/queries/team-lifecycle";
import { withAuthAction } from "@/lib/action-helpers";
import { listMyTeamSummaries } from "@/lib/team-summaries";
import {
  deleteTeamPermanentlySchema,
  teamIdScopeSchema,
  updateTeamProfileSchema,
} from "@/schemas/lifecycle.schema";

function refreshTeamPaths() {
  revalidatePath("/arena", "layout");
  revalidatePath("/arena/team");
  revalidatePath("/arena/profile");
  revalidatePath("/arena/club");
}

export const getTeamLifecycleStatus = withAuthAction(
  teamIdScopeSchema,
  (user, input) => teamLifecycle.getTeamLifecycleStatus(db, user.id, input),
);

export const updateTeamProfile = withAuthAction(
  updateTeamProfileSchema,
  async (user, input) => {
    const result = await teamLifecycle.updateTeamProfile(db, user.id, input);
    if (result.success) refreshTeamPaths();
    return result;
  },
);

export const deleteTeamPermanently = withAuthAction(
  deleteTeamPermanentlySchema,
  async (user, input) => {
    const result = await teamLifecycle.deleteTeamPermanently(
      db,
      user.id,
      input,
    );
    if (result.success) refreshTeamPaths();
    return result;
  },
);

export const archiveTeam = withAuthAction(
  teamIdScopeSchema,
  async (user, input) => {
    const result = await teamLifecycle.archiveTeam(db, user.id, input);
    if (result.success) refreshTeamPaths();
    return result;
  },
);

export const reactivateTeam = withAuthAction(
  teamIdScopeSchema,
  async (user, input) => {
    const result = await teamLifecycle.reactivateTeam(db, user.id, input);
    if (result.success) refreshTeamPaths();
    return result;
  },
);

export const listMyArchivedTeams = withAuthAction(
  z.object({}).optional(),
  async user => {
    const archived = await listMyTeamSummaries(user.id, { archivedOnly: true });
    return {
      success: true,
      data: archived.map(team => ({
        id: team.id,
        name: team.name,
        slug: team.slug,
        location: team.location,
        category: team.category,
        clubId: team.clubId,
        isOwner: team.isOwner,
        archivedAt: team.archivedAt ? team.archivedAt.toISOString() : null,
      })),
    };
  },
);
