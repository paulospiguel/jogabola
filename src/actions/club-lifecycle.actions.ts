"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import * as clubLifecycle from "@/db/queries/club-lifecycle";
import { withAuthAction } from "@/lib/action-helpers";
import {
  clubIdScopeSchema,
  deleteClubPermanentlySchema,
  updateClubProfileSchema,
} from "@/schemas/lifecycle.schema";

function refreshClubPaths(clubId?: number) {
  revalidatePath("/arena", "layout");
  revalidatePath("/arena/club");
  if (clubId) {
    revalidatePath(`/arena/club/${clubId}`);
    revalidatePath(`/arena/club/${clubId}/settings`);
  }
}

export const getClubLifecycleStatus = withAuthAction(
  clubIdScopeSchema,
  (user, input) => clubLifecycle.getClubLifecycleStatus(db, user.id, input),
);

export const updateClubProfile = withAuthAction(
  updateClubProfileSchema,
  async (user, input) => {
    const result = await clubLifecycle.updateClubProfile(db, user.id, input);
    if (result.success) refreshClubPaths(input.clubId);
    return result;
  },
);

export const deleteClubPermanently = withAuthAction(
  deleteClubPermanentlySchema,
  async (user, input) => {
    const result = await clubLifecycle.deleteClubPermanently(
      db,
      user.id,
      input,
    );
    if (result.success) refreshClubPaths(input.clubId);
    return result;
  },
);

export const archiveClub = withAuthAction(
  clubIdScopeSchema,
  async (user, input) => {
    const result = await clubLifecycle.archiveClub(db, user.id, input);
    if (result.success) refreshClubPaths(input.clubId);
    return result;
  },
);

export const reactivateClub = withAuthAction(
  clubIdScopeSchema,
  async (user, input) => {
    const result = await clubLifecycle.reactivateClub(db, user.id, input);
    if (result.success) refreshClubPaths(input.clubId);
    return result;
  },
);

export const listMyArchivedClubs = withAuthAction(
  z.object({}).optional(),
  user => clubLifecycle.listMyArchivedClubs(db, user.id),
);
