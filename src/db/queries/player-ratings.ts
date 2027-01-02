import { inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { playerRatings } from "@/db/schema";

/** Overall rating by user, only for people who rated themselves. */
export async function getRatingsForUsers(
  userIds: string[],
): Promise<Map<string, number>> {
  if (userIds.length === 0) return new Map();

  const rows = await db
    .select({
      userId: playerRatings.userId,
      overall: playerRatings.overall,
    })
    .from(playerRatings)
    .where(inArray(playerRatings.userId, userIds));

  return new Map(rows.map(r => [r.userId, r.overall]));
}
