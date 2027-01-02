"use server";

import { and, eq, isNotNull, isNull, notInArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import {
  eraseAccountPersonalData,
  eraseBillingLink,
  eraseOwnedPayoutDetails,
  releaseUpcomingPlaces,
} from "@/db/queries/account-deletion";
import { exportPersonalData } from "@/db/queries/account-export";
import {
  accountTransferRequests,
  billingSubscriptions,
  clubs,
  teams,
  user,
} from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import { closeStripeCustomer } from "@/lib/billing/close-customer";
import { scheduleCallupEmails } from "@/lib/callup-email-delivery";
import { classifyErrorSafely } from "@/lib/safe-error";

export interface AccountDeletionBlockers {
  activeTeams: { id: number; name: string }[];
  activeClubs: { id: number; name: string }[];
  /** Does not block: deleting the account also ends the subscription. */
  hasSubscription: boolean;
}

const ENDED_SUBSCRIPTION = ["canceled", "incomplete_expired"];

class SubscriptionNotCancelledError extends Error {}

export const getAccountDeletionBlockers = withAuthAction(
  z.object({}).optional(),
  async (
    authUser,
  ): Promise<{ success: true; data: AccountDeletionBlockers }> => {
    const [activeTeams, activeClubs, subscriptions] = await Promise.all([
      db
        .select({ id: teams.id, name: teams.name })
        .from(teams)
        .where(and(eq(teams.ownerId, authUser.id), isNull(teams.archivedAt))),
      db
        .select({ id: clubs.id, name: clubs.name })
        .from(clubs)
        .where(and(eq(clubs.ownerId, authUser.id), isNull(clubs.archivedAt))),
      db
        .select({ id: billingSubscriptions.id })
        .from(billingSubscriptions)
        .where(
          and(
            eq(billingSubscriptions.userId, authUser.id),
            notInArray(billingSubscriptions.status, ENDED_SUBSCRIPTION),
          ),
        ),
    ]);

    return {
      success: true,
      data: {
        activeTeams,
        activeClubs,
        hasSubscription: subscriptions.length > 0,
      },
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

      // While the ownership link still says which teams were theirs.
      await eraseOwnedPayoutDetails(tx, authUser.id);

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

      const releasedEventIds = await releaseUpcomingPlaces(tx, authUser.id);
      await eraseAccountPersonalData(tx, current, new Date());

      // Last step: nothing else can fail after Stripe cancels, and when Stripe
      // does not confirm, the whole deletion is undone.
      const stripeCustomerId = await eraseBillingLink(tx, authUser.id);
      if (stripeCustomerId) {
        try {
          await closeStripeCustomer(stripeCustomerId);
        } catch (cause) {
          throw new SubscriptionNotCancelledError("Stripe", { cause });
        }
      }
      return { success: true as const, data: null, releasedEventIds };
    });

    if (!outcome.success) return outcome;
    revalidatePath("/arena");
    // People promoted from the waiting list are told by email.
    if (outcome.releasedEventIds?.length)
      scheduleCallupEmails(outcome.releasedEventIds);
    return { success: true, data: null };
  } catch (err) {
    if (err instanceof SubscriptionNotCancelledError) {
      console.error(
        "[account] subscription not cancelled",
        classifyErrorSafely(err.cause),
      );
      return {
        success: false,
        error: { code: "SUBSCRIPTION_CANCEL_FAILED" },
      };
    }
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
