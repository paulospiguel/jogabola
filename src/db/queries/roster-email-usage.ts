import { and, eq, lt, lte, ne, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import type { TeamWriteTransaction } from "@/db/queries/team-authz";
import { rosterEmailUsage } from "@/db/schema/roster-email-usage";
import { monthKey } from "@/lib/plan-limits";

const minIntervalMs = 5_000;

/** Count an attempt before dispatch so retries and timeouts cannot exceed quota. */
export async function claimRosterEmail(
  tx: TeamWriteTransaction,
  ownerId: string,
  monthlyLimit: number,
  now = new Date(),
): Promise<"allowed" | "ROSTER_EMAIL_MONTHLY_LIMIT" | "ROSTER_EMAIL_COOLDOWN"> {
  const month = monthKey(now);
  const [reservation] = await tx
    .insert(rosterEmailUsage)
    .values({ ownerId, month, attempted: 1, lastAttemptAt: now })
    .onConflictDoUpdate({
      target: rosterEmailUsage.ownerId,
      set: {
        month,
        lastAttemptAt: now,
        attempted: sql`case
          when ${rosterEmailUsage.month} = ${month}
            then ${rosterEmailUsage.attempted} + 1
          else 1 end`,
      },
      setWhere: and(
        lte(
          rosterEmailUsage.lastAttemptAt,
          new Date(now.getTime() - minIntervalMs),
        ),
        or(
          ne(rosterEmailUsage.month, month),
          lt(rosterEmailUsage.attempted, monthlyLimit),
        ),
      ),
    })
    .returning({ ownerId: rosterEmailUsage.ownerId });

  if (reservation) return "allowed";

  const attempted = await getRosterEmailUsage(ownerId, now, tx);
  return attempted >= monthlyLimit
    ? "ROSTER_EMAIL_MONTHLY_LIMIT"
    : "ROSTER_EMAIL_COOLDOWN";
}

export async function getRosterEmailUsage(
  ownerId: string,
  now = new Date(),
  executor: Pick<typeof db, "select"> = db,
): Promise<number> {
  const [row] = await executor
    .select({ attempted: rosterEmailUsage.attempted })
    .from(rosterEmailUsage)
    .where(
      and(
        eq(rosterEmailUsage.ownerId, ownerId),
        eq(rosterEmailUsage.month, monthKey(now)),
      ),
    );

  return row?.attempted ?? 0;
}
