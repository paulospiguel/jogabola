import { createHash, randomUUID } from "node:crypto";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db/client";
import { verification } from "@/db/schema";

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_ALLOWED_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
export const OTP_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const OTP_EMAIL_MAX_REQUESTS = 3;
export const OTP_IP_MAX_REQUESTS = 10;

// Separate prefix outside `sign-in-otp-*` and fixed sha256 hex key so no
// crafted email address (e.g. `ratelimit-victim@example.com`) can collide with
// or overwrite another user's rate-limit record.
export function getEmailRateLimitIdentifier(email: string) {
  const emailHash = createHash("sha256").update(email).digest("hex");
  return `otp-rl:email:${emailHash}`;
}

export function getIpRateLimitIdentifier(ipHash: string) {
  return `otp-rl:ip:${ipHash}`;
}

export function parseRateLimitValue(value: string) {
  const parts = value.split(":");
  if (parts.length !== 3) return null;
  const count = Number.parseInt(parts[0] ?? "", 10);
  const windowStartMs = Number.parseInt(parts[1] ?? "", 10);
  const lastSentMs = Number.parseInt(parts[2] ?? "", 10);
  if (
    !Number.isFinite(count) ||
    !Number.isFinite(windowStartMs) ||
    !Number.isFinite(lastSentMs)
  ) {
    return null;
  }
  return { count, windowStartMs, lastSentMs };
}

export async function getClientIpHash(): Promise<string | null> {
  try {
    const hdrs = await headers();
    const forwardedFor = hdrs.get("x-forwarded-for");
    const realIp = hdrs.get("x-real-ip");
    const rawIp = forwardedFor?.split(",")[0]?.trim() || realIp?.trim();
    if (!rawIp) return null;
    return createHash("sha256").update(rawIp).digest("hex").slice(0, 16);
  } catch {
    return null;
  }
}

export type OtpStore = Pick<
  typeof db,
  "select" | "insert" | "update" | "delete"
>;

/**
 * Runs the check and the record of one request in a single transaction, one
 * at a time per email and per origin, so simultaneous requests cannot all
 * read the same counter and send several emails.
 */
export function withOtpLock<T>(
  email: string,
  ipHash: string | null,
  run: (store: OtpStore) => Promise<T>,
): Promise<T> {
  const keys = [
    ...(ipHash ? [getIpRateLimitIdentifier(ipHash)] : []),
    getEmailRateLimitIdentifier(email),
  ];
  return db.transaction(async tx => {
    for (const key of keys) {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`,
      );
    }
    return run(tx);
  });
}

export async function upsertRateLimitRow(params: {
  store: OtpStore;
  existingRow: typeof verification.$inferSelect | undefined;
  identifier: string;
  count: number;
  windowStartMs: number;
  now: Date;
  expiresAt: Date;
}) {
  const value = `${params.count}:${params.windowStartMs}:${params.now.getTime()}`;
  if (params.existingRow) {
    await params.store
      .update(verification)
      .set({
        value,
        expiresAt: params.expiresAt,
        updatedAt: params.now,
      })
      .where(eq(verification.id, params.existingRow.id));
    return;
  }

  await params.store.insert(verification).values({
    id: randomUUID(),
    identifier: params.identifier,
    value,
    expiresAt: params.expiresAt,
    createdAt: params.now,
    updatedAt: params.now,
  });
}

type RateLimitDecision =
  | { allowed: true }
  | {
      allowed: false;
      errorCode: "OTP_COOLDOWN" | "RATE_LIMITED";
      retryAfterSeconds: number;
    };

export async function checkAndRecordOtpRateLimit(
  rawEmail: string,
): Promise<RateLimitDecision> {
  const email = rawEmail.trim().toLowerCase();
  const ipHash = await getClientIpHash();
  return withOtpLock(email, ipHash, store =>
    decideAndRecord(store, email, ipHash),
  );
}

async function decideAndRecord(
  store: OtpStore,
  email: string,
  ipHash: string | null,
): Promise<RateLimitDecision> {
  const emailRateLimitIdentifier = getEmailRateLimitIdentifier(email);
  const ipRateLimitIdentifier = ipHash
    ? getIpRateLimitIdentifier(ipHash)
    : null;
  const identifiers = ipRateLimitIdentifier
    ? [emailRateLimitIdentifier, ipRateLimitIdentifier]
    : [emailRateLimitIdentifier];

  const now = new Date();
  const nowMs = now.getTime();

  const rows = await store
    .select()
    .from(verification)
    .where(inArray(verification.identifier, identifiers))
    .orderBy(desc(verification.updatedAt), desc(verification.createdAt));

  const emailRateLimitRow = rows.find(
    row => row.identifier === emailRateLimitIdentifier,
  );
  const ipRateLimitRow = ipRateLimitIdentifier
    ? rows.find(row => row.identifier === ipRateLimitIdentifier)
    : undefined;

  const parsedEmailRl = emailRateLimitRow
    ? parseRateLimitValue(emailRateLimitRow.value)
    : null;
  const parsedIpRl = ipRateLimitRow
    ? parseRateLimitValue(ipRateLimitRow.value)
    : null;

  if (
    parsedEmailRl &&
    nowMs - parsedEmailRl.lastSentMs < OTP_RESEND_COOLDOWN_MS
  ) {
    return {
      allowed: false,
      errorCode: "OTP_COOLDOWN",
      retryAfterSeconds: Math.max(
        1,
        Math.ceil(
          (OTP_RESEND_COOLDOWN_MS - (nowMs - parsedEmailRl.lastSentMs)) / 1000,
        ),
      ),
    };
  }

  const emailWindowActive = Boolean(
    emailRateLimitRow &&
      emailRateLimitRow.expiresAt > now &&
      parsedEmailRl !== null,
  );
  if (
    emailWindowActive &&
    parsedEmailRl &&
    parsedEmailRl.count >= OTP_EMAIL_MAX_REQUESTS
  ) {
    return {
      allowed: false,
      errorCode: "RATE_LIMITED",
      retryAfterSeconds: Math.max(
        1,
        Math.ceil(
          ((emailRateLimitRow?.expiresAt.getTime() ?? nowMs) - nowMs) / 1000,
        ),
      ),
    };
  }

  const ipWindowActive = Boolean(
    ipRateLimitRow && ipRateLimitRow.expiresAt > now && parsedIpRl !== null,
  );
  if (ipWindowActive && parsedIpRl && parsedIpRl.count >= OTP_IP_MAX_REQUESTS) {
    return {
      allowed: false,
      errorCode: "RATE_LIMITED",
      retryAfterSeconds: Math.max(
        1,
        Math.ceil(
          ((ipRateLimitRow?.expiresAt.getTime() ?? nowMs) - nowMs) / 1000,
        ),
      ),
    };
  }

  await upsertRateLimitRow({
    store,
    existingRow: emailRateLimitRow,
    identifier: emailRateLimitIdentifier,
    count: emailWindowActive && parsedEmailRl ? parsedEmailRl.count + 1 : 1,
    windowStartMs:
      emailWindowActive && parsedEmailRl ? parsedEmailRl.windowStartMs : nowMs,
    now,
    expiresAt:
      emailWindowActive && emailRateLimitRow
        ? emailRateLimitRow.expiresAt
        : new Date(nowMs + OTP_RATE_LIMIT_WINDOW_MS),
  });

  if (ipRateLimitIdentifier) {
    await upsertRateLimitRow({
      store,
      existingRow: ipRateLimitRow,
      identifier: ipRateLimitIdentifier,
      count: ipWindowActive && parsedIpRl ? parsedIpRl.count + 1 : 1,
      windowStartMs:
        ipWindowActive && parsedIpRl ? parsedIpRl.windowStartMs : nowMs,
      now,
      expiresAt:
        ipWindowActive && ipRateLimitRow
          ? ipRateLimitRow.expiresAt
          : new Date(nowMs + OTP_RATE_LIMIT_WINDOW_MS),
    });
  }

  return { allowed: true };
}
