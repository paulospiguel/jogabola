"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { clubs, teamPages, teams } from "@/db/schema";
import { getAuthUser } from "@/lib/action-helpers";
import { active } from "./data";
import { complete, pageSchema, publicData, teamPagePath } from "./model";

const base = z.object({
  teamId: z.number().int().positive(),
  revision: z.number().int().nonnegative(),
});
const input = z.discriminatedUnion("mode", [
  base.extend({ mode: z.enum(["save", "publish"]), page: pageSchema }),
  base.extend({ mode: z.literal("withdraw") }),
]);
export async function saveTeamPage(value: unknown) {
  const user = await getAuthUser();
  const parsed = input.safeParse(value);
  if (!user || !parsed.success) return { error: "invalid" } as const;
  const { teamId, revision, mode } = parsed.data;
  if (parsed.data.mode === "publish" && !complete(parsed.data.page))
    return { error: "incomplete" } as const;
  try {
    const result = await db.transaction(async tx => {
      const [team] = await tx
        .select({ slug: teams.slug })
        .from(teams)
        .leftJoin(clubs, eq(teams.clubId, clubs.id))
        .where(and(eq(teams.id, teamId), eq(teams.ownerId, user.id), active))
        .for("update", { of: teams });
      if (!team) return null;
      if (parsed.data.mode === "withdraw") {
        const rows = await tx
          .update(teamPages)
          .set({ published: null, revision: revision + 1 })
          .where(
            and(eq(teamPages.teamId, teamId), eq(teamPages.revision, revision)),
          )
          .returning({ id: teamPages.teamId });
        return rows.length ? team.slug : null;
      }
      const page = parsed.data.page;
      const fields = {
        draft: page,
        revision: revision + 1,
        ...(mode === "save"
          ? {}
          : { published: mode === "publish" ? publicData(page) : null }),
      };
      const rows =
        revision === 0
          ? await tx
              .insert(teamPages)
              .values({ teamId, ...fields })
              .onConflictDoNothing()
              .returning({ id: teamPages.teamId })
          : await tx
              .update(teamPages)
              .set(fields)
              .where(
                and(
                  eq(teamPages.teamId, teamId),
                  eq(teamPages.revision, revision),
                ),
              )
              .returning({ id: teamPages.teamId });
      return rows.length ? team.slug : null;
    });
    if (!result) return { error: "conflict" } as const;
    revalidatePath(teamPagePath(result));
    revalidatePath("/arena/team/public");
    return { revision: revision + 1 };
  } catch {
    return { error: "error" } as const;
  }
}
