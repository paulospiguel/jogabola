"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PLAN_LIMITS } from "@/constants/plans";
import { db } from "@/db/client";
import { teams, user as userTable } from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import { resolveEffectivePlanTier } from "@/lib/plan-access";

/**
 * The owner picks which teams stay active when they own more than the plan
 * allows. The rest become read-only; nothing is deleted.
 */
export const chooseActiveTeams = withAuthAction(
  z.object({ teamIds: z.array(z.number().int().positive()).max(1000) }),
  async (user, { teamIds }) => {
    return db.transaction(async tx => {
      const [account] = await tx
        .select({
          planTier: userTable.planTier,
          trialEndsAt: userTable.trialEndsAt,
        })
        .from(userTable)
        .where(eq(userTable.id, user.id))
        .for("no key update");
      if (!account) return { success: false, error: { code: "UNAUTHORIZED" } };

      const tier = await resolveEffectivePlanTier(tx, {
        id: user.id,
        ...account,
      });
      const limit = PLAN_LIMITS[tier].maxTeams;
      const chosen = [...new Set(teamIds)];
      if (chosen.length > limit)
        return { success: false, error: { code: "TOO_MANY_TEAMS" } };

      const owned = await tx
        .select({ id: teams.id })
        .from(teams)
        .where(and(eq(teams.ownerId, user.id), isNull(teams.archivedAt)));
      const ownedIds = owned.map(row => row.id);
      if (!chosen.every(id => ownedIds.includes(id)))
        return { success: false, error: { code: "FORBIDDEN" } };

      // Freeze only the surplus: the owner must use every slot the plan allows.
      if (chosen.length !== Math.min(limit, ownedIds.length))
        return { success: false, error: { code: "INVALID_SELECTION" } };

      const toFreeze = ownedIds.filter(id => !chosen.includes(id));
      const activeIds = chosen;
      if (ownedIds.length <= limit) {
        await tx
          .update(teams)
          .set({ planFrozenAt: null })
          .where(inArray(teams.id, ownedIds));
      } else {
        await tx
          .update(teams)
          .set({ planFrozenAt: null })
          .where(inArray(teams.id, activeIds.length ? activeIds : [-1]));
        await tx
          .update(teams)
          .set({ planFrozenAt: new Date() })
          .where(inArray(teams.id, toFreeze.length ? toFreeze : [-1]));
      }
      revalidatePath("/arena", "layout");
      return { success: true, data: { active: activeIds.length } };
    });
  },
);
