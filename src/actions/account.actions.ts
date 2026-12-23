"use server";

import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { eraseAccountPersonalData } from "@/db/queries/account-deletion";
import { exportPersonalData } from "@/db/queries/account-export";
import { accountTransferRequests, clubs, teams, user } from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import { classifyErrorSafely } from "@/lib/safe-error";

export interface AccountDeletionBlockers {
  activeTeams: { id: number; name: string }[];
  activeClubs: { id: number; name: string }[];
}

export const getAccountDeletionBlockers = withAuthAction(
  z.object({}).optional(),
  async (
    authUser,
  ): Promise<{ success: true; data: AccountDeletionBlockers }> => {
    const [activeTeams, activeClubs] = await Promise.all([
      db
        .select({ id: teams.id, name: teams.name })
        .from(teams)
        .where(and(eq(teams.ownerId, authUser.id), isNull(teams.archivedAt))),
      db
        .select({ id: clubs.id, name: clubs.name })
        .from(clubs)
        .where(and(eq(clubs.ownerId, authUser.id), isNull(clubs.archivedAt))),
    ]);

    return {
      success: true,
      data: { activeTeams, activeClubs },
    };
  },
);

export const deleteAccount = withAuthAction(z.object({}), async authUser => {
  try {
    const outcome = await db.transaction(async tx => {
      // Lock the user row first to serialize with concurrent transfer accepts
      // or team/club reactivations that also take user row locks.
      const [current] = await tx
        .select({
          id: user.id,
          email: user.email,
          anonymizedAt: user.anonymizedAt,
        })
        .from(user)
        .where(eq(user.id, authUser.id))
        .for("no key update");
      if (!current || current.anonymizedAt) {
        return { success: true as const, data: null };
      }

      const [activeTeams, activeClubs] = await Promise.all([
        tx
          .select({ id: teams.id, name: teams.name })
          .from(teams)
          .where(and(eq(teams.ownerId, authUser.id), isNull(teams.archivedAt))),
        tx
          .select({ id: clubs.id, name: clubs.name })
          .from(clubs)
          .where(and(eq(clubs.ownerId, authUser.id), isNull(clubs.archivedAt))),
      ]);

      if (activeTeams.length > 0 || activeClubs.length > 0) {
        return {
          success: false as const,
          error: { code: "ACCOUNT_HAS_ACTIVE_OWNED_SPACES" },
        };
      }

      // Already-archived spaces keep competitive, session, and payment
      // history intact after the owner removes their personal account.
      await Promise.all([
        tx
          .update(teams)
          .set({ ownerId: null, updatedAt: new Date() })
          .where(
            and(eq(teams.ownerId, authUser.id), isNotNull(teams.archivedAt)),
          ),
        tx
          .update(clubs)
          .set({ ownerId: null, updatedAt: new Date() })
          .where(
            and(eq(clubs.ownerId, authUser.id), isNotNull(clubs.archivedAt)),
          ),
      ]);

      await eraseAccountPersonalData(tx, current, new Date());
      return { success: true as const, data: null };
    });

    if (outcome.success) {
      revalidatePath("/arena");
    }
    return outcome;
  } catch (err) {
    console.error("[account] delete failed", classifyErrorSafely(err));
    return { success: false, error: { code: "DELETE_FAILED" } };
  }
});

export const exportMyAccount = withAuthAction(z.object({}), async authUser => {
  try {
    const data = await exportPersonalData(authUser.id);
    return data
      ? { success: true, data }
      : { success: false, error: { code: "UNAUTHORIZED" } };
  } catch (error) {
    console.error("[account] export failed", classifyErrorSafely(error));
    return { success: false, error: { code: "ACCOUNT_EXPORT_FAILED" } };
  }
});

export const transferAccount = withAuthAction(
  z.object({ newEmail: z.string().email() }),
  async (authUser, { newEmail }) => {
    try {
      const [existing] = await db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.email, newEmail))
        .limit(1);

      if (existing) {
        return { success: false, error: { code: "EMAIL_ALREADY_IN_USE" } };
      }

      // Cancel any previous pending request from this user
      await db
        .update(accountTransferRequests)
        .set({ status: "cancelled" })
        .where(
          and(
            eq(accountTransferRequests.userId, authUser.id),
            eq(accountTransferRequests.status, "pending"),
          ),
        );

      // Save new request (expires in 48h)
      const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
      await db.insert(accountTransferRequests).values({
        userId: authUser.id,
        newEmail,
        status: "pending",
        expiresAt,
      });

      revalidatePath("/arena/profile");

      return { success: true, data: { message: "TRANSFER_REQUEST_SENT" } };
    } catch (err) {
      console.error("[account] transfer failed", classifyErrorSafely(err));
      return { success: false, error: { code: "TRANSFER_FAILED" } };
    }
  },
);

export const cancelTransferRequest = withAuthAction(
  z.object({ requestId: z.number() }),
  async (authUser, { requestId }) => {
    try {
      await db
        .update(accountTransferRequests)
        .set({ status: "cancelled" })
        .where(
          and(
            eq(accountTransferRequests.id, requestId),
            eq(accountTransferRequests.userId, authUser.id),
          ),
        );

      revalidatePath("/arena/profile");
      return { success: true, data: null };
    } catch (err) {
      console.error(
        "[account] cancel transfer failed",
        classifyErrorSafely(err),
      );
      return { success: false, error: { code: "CANCEL_FAILED" } };
    }
  },
);
