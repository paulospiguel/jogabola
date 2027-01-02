import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { and, eq, lte, or, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db/client";
import { verification } from "@/db/schema";

const WINDOW_MS = 15 * 60 * 1000;

export async function takeGuestOtpBudget(bucket: "request" | "verify") {
  const request = await headers();
  const address =
    process.env.VERCEL === "1"
      ? request.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
      : undefined;
  const origin = address && isIP(address) ? address : "unknown";
  const key = createHash("sha256").update(origin).digest("hex");
  const id = `guest-otp-${bucket}:${key}`;
  const now = new Date();
  const expiry = new Date(now.getTime() + WINDOW_MS);
  const limit = bucket === "request" ? 10 : 30;
  const expired = lte(verification.expiresAt, now);
  const [accepted] = await db
    .insert(verification)
    .values({
      id,
      identifier: id,
      value: "1",
      expiresAt: expiry,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: verification.id,
      set: {
        value: sql`CASE WHEN ${expired} THEN '1' ELSE (${verification.value}::integer + 1)::text END`,
        expiresAt: sql`CASE WHEN ${expired} THEN ${expiry.toISOString()}::timestamp ELSE ${verification.expiresAt} END`,
        updatedAt: now,
      },
      setWhere: and(
        eq(verification.identifier, id),
        or(expired, sql`${verification.value}::integer < ${limit}`),
      ),
    })
    .returning({ id: verification.id });
  return !!accepted;
}
