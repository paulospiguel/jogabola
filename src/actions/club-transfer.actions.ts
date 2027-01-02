"use server";

import { createHash, randomBytes } from "node:crypto";
import { and, eq, isNull, or, type SQL } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import {
  type ClubAuditEventType,
  clubAuditEvents,
  clubMembers,
  clubOwnershipTransfers,
  clubs,
  user as userTable,
} from "@/db/schema";
import { withAuthAction, withAuthQuery } from "@/lib/action-helpers";
import { sendClubTransferEmail } from "@/lib/email";
import { isPreLaunchEligible } from "@/lib/launch-gate";
import { recipientLocale } from "@/lib/recipient-locale";
import { classifyErrorSafely } from "@/lib/safe-error";
import {
  clubIdScopeSchema,
  clubTransferIdSchema,
  clubTransferTokenSchema,
  requestClubTransferSchema,
} from "@/schemas/lifecycle.schema";
import { normalizeEmail } from "@/schemas/team-transfer.schema";
import type { ActionResult } from "@/types/common";

const CT = clubOwnershipTransfers;
const TRANSFER_TTL_MS = 7 * 24 * 60 * 60 * 1000;

type ClubTransferRow = typeof clubOwnershipTransfers.$inferSelect;
type Failure = Extract<ActionResult<never>, { success: false }>;
type Caller = { id: string; email: string; emailVerified: boolean };
type TxExecutor = Parameters<Parameters<typeof db.transaction>[0]>[0];

export interface PendingClubTransfer {
  transferId: number;
  toUserId: string | null;
  toName: string | null;
  toEmail: string | null;
  expiresAt: Date;
}

export interface IncomingClubTransfer {
  transferId: number;
  clubName: string;
  fromName: string;
  expiresAt: Date;
}

const fail = (code: string): Failure => ({ success: false, error: { code } });

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

function refreshClubScope(clubId?: number) {
  revalidatePath("/arena", "layout");
  revalidatePath("/arena/club");
  if (clubId) {
    revalidatePath(`/arena/club/${clubId}`);
    revalidatePath(`/arena/club/${clubId}/settings`);
  }
}

function isUniqueViolation(error: unknown): boolean {
  const code = (e: unknown) =>
    typeof e === "object" && e !== null
      ? (e as { code?: unknown }).code
      : undefined;
  return (
    code(error) === "23505" ||
    code((error as { cause?: unknown } | null)?.cause) === "23505"
  );
}

async function recordClubAuditEvent(
  tx: TxExecutor,
  params: {
    clubId: number;
    actorUserId: string | null;
    subjectUserId: string | null;
    type: ClubAuditEventType;
    payload?: Record<string, unknown>;
  },
) {
  await tx.insert(clubAuditEvents).values({
    clubId: params.clubId,
    actorUserId: params.actorUserId,
    subjectUserId: params.subjectUserId,
    type: params.type,
    payload: params.payload ?? {},
  });
}

const isStale = (row: ClubTransferRow, now: Date) =>
  row.status === "pending" && row.expiresAt.getTime() <= now.getTime();

async function expireIfStale(
  tx: TxExecutor,
  row: ClubTransferRow,
  now = new Date(),
): Promise<boolean> {
  if (!isStale(row, now)) return row.status === "expired";
  const updated = await tx
    .update(CT)
    .set({ status: "expired", resolvedAt: now })
    .where(and(eq(CT.id, row.id), eq(CT.status, "pending")))
    .returning({ id: CT.id });

  if (updated.length > 0) {
    await recordClubAuditEvent(tx, {
      clubId: row.clubId,
      actorUserId: null,
      subjectUserId: row.toUserId,
      type: "ownership_transfer_expired",
      payload: { transferId: row.id },
    });
  }
  row.status = "expired";
  return true;
}

async function expireStaleRows(rows: ClubTransferRow[]) {
  if (rows.length === 0) return;
  const ordered = [...rows].sort((a, b) => a.id - b.id);
  await db.transaction(async tx => {
    for (const stale of ordered) {
      const [locked] = await tx
        .select()
        .from(CT)
        .where(eq(CT.id, stale.id))
        .for("update");
      if (locked) await expireIfStale(tx, locked);
    }
  });
}

function recipientError(
  row: Pick<ClubTransferRow, "fromUserId" | "toUserId" | "toEmail">,
  caller: Caller,
): string | null {
  if (row.fromUserId === caller.id) return "CANNOT_TRANSFER_TO_SELF";
  if (row.toUserId) {
    return row.toUserId === caller.id ? null : "TRANSFER_NOT_FOR_YOU";
  }
  if (!row.toEmail || normalizeEmail(caller.email) !== row.toEmail) {
    return "TRANSFER_NOT_FOR_YOU";
  }
  return caller.emailVerified ? null : "EMAIL_NOT_VERIFIED";
}

type ResolveOutcome =
  | { kind: "failure"; failure: Failure }
  | { kind: "done"; row: ClubTransferRow }
  | { kind: "pending"; row: ClubTransferRow };

async function resolveForRecipient(
  tx: TxExecutor,
  where: SQL,
  userId: string,
  intent: "accept" | "decline",
): Promise<ResolveOutcome> {
  const [found] = await tx
    .select({
      transferId: CT.id,
      clubId: CT.clubId,
      fromUserId: CT.fromUserId,
      toUserId: CT.toUserId,
      toEmail: CT.toEmail,
    })
    .from(CT)
    .where(where)
    .limit(1);
  if (!found) return { kind: "failure", failure: fail("TRANSFER_NOT_FOUND") };

  const [caller] = await tx
    .select({
      id: userTable.id,
      email: userTable.email,
      emailVerified: userTable.emailVerified,
    })
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1);
  if (!caller) return { kind: "failure", failure: fail("UNAUTHORIZED") };

  const mismatch = recipientError(found, caller);
  if (mismatch) return { kind: "failure", failure: fail(mismatch) };

  let clubArchived = false;
  let ownerId: string | null = null;
  if (intent === "accept") {
    const [club] = await tx
      .select({ ownerId: clubs.ownerId, archivedAt: clubs.archivedAt })
      .from(clubs)
      .where(eq(clubs.id, found.clubId))
      .for("no key update");
    ownerId = club?.ownerId ?? null;
    clubArchived = club?.archivedAt != null;
  }

  const [row] = await tx
    .select()
    .from(CT)
    .where(eq(CT.id, found.transferId))
    .for("update");
  if (!row) return { kind: "failure", failure: fail("TRANSFER_NOT_FOUND") };
  const lockedMismatch = recipientError(row, caller);
  if (lockedMismatch) return { kind: "failure", failure: fail(lockedMismatch) };

  if (row.status === "accepted") {
    return intent === "accept" && row.toUserId === userId
      ? { kind: "done", row }
      : { kind: "failure", failure: fail("TRANSFER_NOT_FOUND") };
  }
  if (await expireIfStale(tx, row)) {
    return { kind: "failure", failure: fail("TRANSFER_EXPIRED") };
  }
  if (row.status !== "pending") {
    return { kind: "failure", failure: fail("TRANSFER_NOT_FOUND") };
  }

  if (intent === "accept") {
    if (clubArchived) {
      return { kind: "failure", failure: fail("CLUB_ARCHIVED") };
    }
    if (ownerId !== row.fromUserId) {
      return { kind: "failure", failure: fail("FORBIDDEN") };
    }
  }

  return { kind: "pending", row };
}

async function acceptTransfer(
  where: SQL,
  userId: string,
): Promise<ActionResult<{ clubId: number }>> {
  const outcome = await db.transaction(
    async (tx): Promise<ActionResult<{ clubId: number }>> => {
      const resolved = await resolveForRecipient(tx, where, userId, "accept");
      if (resolved.kind === "failure") return resolved.failure;
      const { row } = resolved;
      if (resolved.kind === "done") {
        return { success: true, data: { clubId: row.clubId } };
      }

      if (row.toUserId) {
        const [member] = await tx
          .select({ id: clubMembers.id })
          .from(clubMembers)
          .where(
            and(
              eq(clubMembers.clubId, row.clubId),
              eq(clubMembers.userId, userId),
            ),
          )
          .limit(1);
        if (!member) {
          return fail("RECIPIENT_NOT_MEMBER");
        }
      }

      const now = new Date();
      await tx
        .update(clubs)
        .set({ ownerId: userId, updatedAt: now })
        .where(eq(clubs.id, row.clubId));

      // The new owner must hold admin capability inside the club.
      await tx
        .insert(clubMembers)
        .values({ clubId: row.clubId, userId, role: "admin" })
        .onConflictDoUpdate({
          target: [clubMembers.clubId, clubMembers.userId],
          set: { role: "admin" },
        });

      const accepted = await tx
        .update(CT)
        .set({ status: "accepted", toUserId: userId, resolvedAt: now })
        .where(and(eq(CT.id, row.id), eq(CT.status, "pending")))
        .returning({ id: CT.id });

      if (accepted.length !== 1) {
        throw new Error("Club ownership transfer changed state during accept");
      }

      await recordClubAuditEvent(tx, {
        clubId: row.clubId,
        actorUserId: userId,
        subjectUserId: userId,
        type: "ownership_transfer_accepted",
        payload: { transferId: row.id, fromUserId: row.fromUserId },
      });

      return { success: true, data: { clubId: row.clubId } };
    },
  );

  if (outcome.success) {
    refreshClubScope(outcome.data.clubId);
  }
  return outcome;
}

async function acceptIfEligible(
  where: SQL,
  user: { id: string; email: string },
): Promise<ActionResult<{ clubId: number }>> {
  if (!(await isPreLaunchEligible(user.email))) {
    return fail("RECIPIENT_NOT_ELIGIBLE");
  }
  return acceptTransfer(where, user.id);
}

async function cancelAfterEmailFailure(
  clubId: number,
  transferId: number,
  actorUserId: string,
  subjectUserId: string | null,
) {
  await db.transaction(async tx => {
    const cancelled = await tx
      .update(CT)
      .set({ status: "cancelled", resolvedAt: new Date() })
      .where(and(eq(CT.id, transferId), eq(CT.status, "pending")))
      .returning({ id: CT.id });
    if (cancelled.length > 0) {
      await recordClubAuditEvent(tx, {
        clubId,
        actorUserId,
        subjectUserId,
        type: "ownership_transfer_cancelled",
        payload: { transferId, reason: "email_failed" },
      });
    }
  });
}

async function declineTransfer(
  where: SQL,
  userId: string,
): Promise<ActionResult<{ declined: true }>> {
  const outcome = await db.transaction(
    async (tx): Promise<ActionResult<{ declined: true; clubId: number }>> => {
      const resolved = await resolveForRecipient(tx, where, userId, "decline");
      if (resolved.kind === "failure") return resolved.failure;
      if (resolved.kind === "done") return fail("TRANSFER_NOT_FOUND");

      await tx
        .update(CT)
        .set({ status: "cancelled", resolvedAt: new Date() })
        .where(eq(CT.id, resolved.row.id));

      await recordClubAuditEvent(tx, {
        clubId: resolved.row.clubId,
        actorUserId: userId,
        subjectUserId: userId,
        type: "ownership_transfer_cancelled",
        payload: { transferId: resolved.row.id, reason: "declined" },
      });

      return {
        success: true,
        data: { declined: true, clubId: resolved.row.clubId },
      };
    },
  );

  if (outcome.success) {
    refreshClubScope(outcome.data.clubId);
    return { success: true, data: { declined: true } };
  }
  return outcome;
}

export const requestClubOwnershipTransfer = withAuthAction(
  requestClubTransferSchema,
  async (
    user,
    data,
  ): Promise<ActionResult<{ transferId: number; expiresAt: Date }>> => {
    const [club] = await db
      .select({
        id: clubs.id,
        name: clubs.name,
        ownerId: clubs.ownerId,
        archivedAt: clubs.archivedAt,
      })
      .from(clubs)
      .where(eq(clubs.id, data.clubId))
      .limit(1);

    if (!club) return fail("CLUB_NOT_FOUND");
    if (club.ownerId !== user.id) return fail("FORBIDDEN");
    if (club.archivedAt !== null) return fail("CLUB_ARCHIVED");
    if (data.confirmClubName.trim() !== club.name) {
      return fail("CLUB_NAME_MISMATCH");
    }

    let toUserId: string | null = null;
    let recipientEmail = "";

    if (data.toUserId) {
      if (data.toUserId === user.id) return fail("CANNOT_TRANSFER_TO_SELF");
      const [member] = await db
        .select({ email: userTable.email })
        .from(clubMembers)
        .innerJoin(userTable, eq(userTable.id, clubMembers.userId))
        .where(
          and(
            eq(clubMembers.clubId, data.clubId),
            eq(clubMembers.userId, data.toUserId),
          ),
        )
        .limit(1);

      if (!member) return fail("RECIPIENT_NOT_MEMBER");
      toUserId = data.toUserId;
      recipientEmail = normalizeEmail(member.email);
    } else {
      recipientEmail = normalizeEmail(data.toEmail ?? "");
      if (recipientEmail === normalizeEmail(user.email)) {
        return fail("CANNOT_TRANSFER_TO_SELF");
      }
      if (!(await isPreLaunchEligible(recipientEmail))) {
        return fail("RECIPIENT_NOT_ELIGIBLE");
      }
    }

    const token = randomBytes(32).toString("base64url");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + TRANSFER_TTL_MS);

    let created: ActionResult<{ transferId: number; expiresAt: Date }>;
    try {
      created = await db.transaction(async tx => {
        const [locked] = await tx
          .select({ ownerId: clubs.ownerId, archivedAt: clubs.archivedAt })
          .from(clubs)
          .where(eq(clubs.id, data.clubId))
          .for("no key update");
        if (locked?.ownerId !== user.id) return fail("FORBIDDEN");
        if (locked.archivedAt != null) return fail("CLUB_ARCHIVED");

        const [pending] = await tx
          .select()
          .from(CT)
          .where(and(eq(CT.clubId, data.clubId), eq(CT.status, "pending")))
          .for("update");
        if (pending && !(await expireIfStale(tx, pending, now))) {
          return fail("TRANSFER_ALREADY_PENDING");
        }

        const [inserted] = await tx
          .insert(CT)
          .values({
            clubId: data.clubId,
            fromUserId: user.id,
            toUserId,
            toEmail: toUserId ? null : recipientEmail,
            tokenHash: hashToken(token),
            status: "pending",
            expiresAt,
          })
          .returning({ id: CT.id });

        await recordClubAuditEvent(tx, {
          clubId: data.clubId,
          actorUserId: user.id,
          subjectUserId: toUserId,
          type: "ownership_transfer_requested",
          payload: {
            transferId: inserted.id,
            toEmail: toUserId ? null : recipientEmail,
            expiresAt: expiresAt.toISOString(),
          },
        });

        return { success: true, data: { transferId: inserted.id, expiresAt } };
      });
    } catch (error) {
      if (isUniqueViolation(error)) return fail("TRANSFER_ALREADY_PENDING");
      throw error;
    }

    if (!created.success) return created;

    let sent = false;
    try {
      const delivery = await sendClubTransferEmail(
        recipientEmail,
        {
          clubName: club.name,
          fromName: user.name,
          expiresAt,
          token,
        },
        await recipientLocale(recipientEmail),
      );
      sent = delivery.success;
    } catch (error) {
      console.error(
        "[club-transfer] email send failed",
        classifyErrorSafely(error),
      );
    }

    if (!sent) {
      await cancelAfterEmailFailure(
        data.clubId,
        created.data.transferId,
        user.id,
        toUserId,
      );
      refreshClubScope(data.clubId);
      return fail("EMAIL_SEND_FAILED");
    }

    refreshClubScope(data.clubId);
    return created;
  },
);

export const cancelClubOwnershipTransfer = withAuthAction(
  clubIdScopeSchema,
  async (user, data): Promise<ActionResult<{ cancelled: true }>> => {
    const [club] = await db
      .select({ ownerId: clubs.ownerId })
      .from(clubs)
      .where(eq(clubs.id, data.clubId))
      .limit(1);
    if (!club) return fail("CLUB_NOT_FOUND");
    if (club.ownerId !== user.id) return fail("FORBIDDEN");

    const outcome = await db.transaction(
      async (tx): Promise<ActionResult<{ cancelled: true }>> => {
        const [locked] = await tx
          .select({ ownerId: clubs.ownerId, archivedAt: clubs.archivedAt })
          .from(clubs)
          .where(eq(clubs.id, data.clubId))
          .for("no key update");
        if (locked?.ownerId !== user.id) return fail("FORBIDDEN");
        if (locked.archivedAt != null) return fail("CLUB_ARCHIVED");

        const [pending] = await tx
          .select()
          .from(CT)
          .where(and(eq(CT.clubId, data.clubId), eq(CT.status, "pending")))
          .for("update");
        if (!pending) return fail("TRANSFER_NOT_FOUND");
        if (await expireIfStale(tx, pending)) return fail("TRANSFER_EXPIRED");

        await tx
          .update(CT)
          .set({ status: "cancelled", resolvedAt: new Date() })
          .where(eq(CT.id, pending.id));

        await recordClubAuditEvent(tx, {
          clubId: data.clubId,
          actorUserId: user.id,
          subjectUserId: pending.toUserId,
          type: "ownership_transfer_cancelled",
          payload: { transferId: pending.id, reason: "cancelled" },
        });
        return { success: true, data: { cancelled: true } };
      },
    );

    if (outcome.success) refreshClubScope(data.clubId);
    return outcome;
  },
);

export const acceptClubOwnershipTransfer = withAuthAction(
  clubTransferTokenSchema,
  async (user, data) =>
    acceptIfEligible(eq(CT.tokenHash, hashToken(data.token)), user),
);

export const acceptClubOwnershipTransferById = withAuthAction(
  clubTransferIdSchema,
  async (user, data) => acceptIfEligible(eq(CT.id, data.transferId), user),
);

export const declineClubOwnershipTransfer = withAuthAction(
  clubTransferTokenSchema,
  async (user, data) =>
    declineTransfer(eq(CT.tokenHash, hashToken(data.token)), user.id),
);

export const declineClubOwnershipTransferById = withAuthAction(
  clubTransferIdSchema,
  async (user, data) => declineTransfer(eq(CT.id, data.transferId), user.id),
);

export const getClubTransferByToken = withAuthAction(
  clubTransferTokenSchema,
  async (
    _user,
    data,
  ): Promise<
    ActionResult<{
      clubName: string;
      fromName: string;
      expiresAt: Date;
      status: string;
    }>
  > => {
    const [found] = await db
      .select({
        transfer: CT,
        clubName: clubs.name,
        fromName: userTable.name,
      })
      .from(CT)
      .innerJoin(clubs, eq(clubs.id, CT.clubId))
      .innerJoin(userTable, eq(userTable.id, CT.fromUserId))
      .where(eq(CT.tokenHash, hashToken(data.token)))
      .limit(1);
    if (!found) return fail("TRANSFER_NOT_FOUND");

    let status: string = found.transfer.status;
    if (isStale(found.transfer, new Date())) {
      await expireStaleRows([found.transfer]);
      status = "expired";
    }

    return {
      success: true,
      data: {
        clubName: found.clubName,
        fromName: found.fromName,
        expiresAt: found.transfer.expiresAt,
        status,
      },
    };
  },
);

export const getPendingClubTransfer = withAuthAction(
  clubIdScopeSchema,
  async (user, data): Promise<ActionResult<PendingClubTransfer | null>> => {
    const [club] = await db
      .select({ ownerId: clubs.ownerId })
      .from(clubs)
      .where(eq(clubs.id, data.clubId))
      .limit(1);
    if (!club) return fail("CLUB_NOT_FOUND");
    if (club.ownerId !== user.id) return fail("FORBIDDEN");

    const [row] = await db
      .select({ transfer: CT, toName: userTable.name })
      .from(CT)
      .leftJoin(userTable, eq(userTable.id, CT.toUserId))
      .where(and(eq(CT.clubId, data.clubId), eq(CT.status, "pending")))
      .limit(1);
    if (!row) return { success: true, data: null };

    if (isStale(row.transfer, new Date())) {
      await expireStaleRows([row.transfer]);
      return { success: true, data: null };
    }

    return {
      success: true,
      data: {
        transferId: row.transfer.id,
        toUserId: row.transfer.toUserId,
        toName: row.toName ?? null,
        toEmail: row.transfer.toEmail,
        expiresAt: row.transfer.expiresAt,
      },
    };
  },
);

export const listMyIncomingClubTransfers = withAuthQuery(
  async (user): Promise<ActionResult<IncomingClubTransfer[]>> => {
    const [caller] = await db
      .select({
        email: userTable.email,
        emailVerified: userTable.emailVerified,
      })
      .from(userTable)
      .where(eq(userTable.id, user.id))
      .limit(1);
    if (!caller) return fail("UNAUTHORIZED");

    const match = caller.emailVerified
      ? or(
          eq(CT.toUserId, user.id),
          and(
            isNull(CT.toUserId),
            eq(CT.toEmail, normalizeEmail(caller.email)),
          ),
        )
      : eq(CT.toUserId, user.id);

    const rows = await db
      .select({
        transfer: CT,
        clubName: clubs.name,
        fromName: userTable.name,
      })
      .from(CT)
      .innerJoin(clubs, eq(clubs.id, CT.clubId))
      .innerJoin(userTable, eq(userTable.id, CT.fromUserId))
      .where(and(eq(CT.status, "pending"), match));

    const now = new Date();
    const stale = rows
      .filter(row => isStale(row.transfer, now))
      .map(row => row.transfer);
    await expireStaleRows(stale);

    const data = rows
      .filter(
        row =>
          !isStale(row.transfer, now) && row.transfer.fromUserId !== user.id,
      )
      .map(row => ({
        transferId: row.transfer.id,
        clubName: row.clubName,
        fromName: row.fromName,
        expiresAt: row.transfer.expiresAt,
      }));

    return { success: true, data };
  },
);
