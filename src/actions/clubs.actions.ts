"use server";

import { z } from "zod";
import { db } from "@/db/client";
import * as clubCalendar from "@/db/queries/club-calendar";
import { withAuthAction } from "@/lib/action-helpers";
import {
  attachTeamToClubSchema,
  clubScopeSchema,
  createClubWithTeamSchema,
  createOpponentSchema,
  createSeasonSchema,
  deleteOpponentSchema,
  deleteSeasonSchema,
  updateOpponentSchema,
  updateSeasonSchema,
} from "@/schemas/club-calendar.schema";

// Club, season and opponent Server Actions (ADR 0004/0005). Identity always
// comes from the session; club scope is derived from persisted rows.

const noInput = z.object({}).optional();
const listClubsInput = z
  .object({
    includeArchived: z.boolean().optional(),
    expectedAccountId: z.string().min(1).optional(),
  })
  .optional();

export const createClubWithTeam = withAuthAction(
  createClubWithTeamSchema.extend({
    expectedAccountId: z.string().min(1).optional(),
  }),
  async (user, { expectedAccountId, ...input }) => {
    if (expectedAccountId && expectedAccountId !== user.id)
      return { success: false, error: { code: "UNAUTHORIZED" } };
    return clubCalendar.createClubWithTeam(db, user.id, input);
  },
);

export const attachTeamToClub = withAuthAction(
  attachTeamToClubSchema.extend({
    expectedAccountId: z.string().min(1).optional(),
  }),
  async (user, { expectedAccountId, ...input }) => {
    if (expectedAccountId && expectedAccountId !== user.id)
      return { success: false, error: { code: "UNAUTHORIZED" } };
    return clubCalendar.attachTeamToClub(db, user.id, input);
  },
);

export const listMyClubs = withAuthAction(
  listClubsInput,
  async (user, input) => {
    if (input?.expectedAccountId && input.expectedAccountId !== user.id)
      return { success: false as const, error: { code: "UNAUTHORIZED" } };
    return clubCalendar.listMyClubs(db, user.id, {
      includeArchived: input?.includeArchived,
    });
  },
);

export const listAttachableTeams = withAuthAction(noInput, user =>
  clubCalendar.listAttachableTeams(db, user.id),
);

export const listVisibleClubTeams = withAuthAction(
  clubScopeSchema,
  (user, input) => clubCalendar.listVisibleClubTeams(db, user.id, input),
);

export const listClubSeasons = withAuthAction(clubScopeSchema, (user, input) =>
  clubCalendar.listClubSeasons(db, user.id, input),
);

export const createSeason = withAuthAction(createSeasonSchema, (user, input) =>
  clubCalendar.createSeason(db, user.id, input),
);

export const updateSeason = withAuthAction(updateSeasonSchema, (user, input) =>
  clubCalendar.updateSeason(db, user.id, input),
);

export const deleteSeason = withAuthAction(deleteSeasonSchema, (user, input) =>
  clubCalendar.deleteSeason(db, user.id, input),
);

export const listClubOpponents = withAuthAction(
  clubScopeSchema,
  (user, input) => clubCalendar.listClubOpponents(db, user.id, input),
);

export const createOpponent = withAuthAction(
  createOpponentSchema,
  (user, input) => clubCalendar.createOpponent(db, user.id, input),
);

export const updateOpponent = withAuthAction(
  updateOpponentSchema,
  (user, input) => clubCalendar.updateOpponent(db, user.id, input),
);

export const deleteOpponent = withAuthAction(
  deleteOpponentSchema,
  (user, input) => clubCalendar.deleteOpponent(db, user.id, input),
);
