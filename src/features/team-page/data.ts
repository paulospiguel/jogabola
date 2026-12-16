import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { clubs, teamPages, teams } from "@/db/schema";
import { pageSchema } from "./model";

export const active = and(isNull(teams.archivedAt), isNull(clubs.archivedAt));
export async function publishedTeam(slug: string) {
  const [row] = await db
    .select({ name: teams.name, content: teamPages.published })
    .from(teams)
    .innerJoin(teamPages, eq(teams.id, teamPages.teamId))
    .leftJoin(clubs, eq(teams.clubId, clubs.id))
    .where(and(eq(teams.slug, slug), active));
  const result = pageSchema.safeParse(row?.content);
  return result.success ? { name: row.name, page: result.data } : null;
}
