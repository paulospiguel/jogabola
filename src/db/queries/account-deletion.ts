import { randomUUID } from "node:crypto";
import { eq, inArray, or, sql } from "drizzle-orm";
import type { TeamWriteTransaction } from "@/db/queries/team-authz";
import {
  account,
  accountTransferRequests,
  attendance,
  clubMembers,
  clubOwnershipTransfers,
  eventMessages,
  guestEventOtp,
  matchReservations,
  notifications,
  passkey,
  paymentProofs,
  payments,
  playerCareerEntries,
  playerFollows,
  playerPublicProfiles,
  playerRatings,
  players,
  profile,
  rosterEmailUsage,
  session,
  teamMembers,
  teamOwnershipTransfers,
  teamStaff,
  user,
  verification,
} from "@/db/schema";
import { getEmailRateLimitIdentifier } from "@/lib/auth-otp-rate-limit";

/** Keep the linked financial and participation records without personal account details. */
export async function eraseAccountPersonalData(
  tx: TeamWriteTransaction,
  current: { id: string; email: string },
  now: Date,
) {
  const { id, email } = current;
  const normalizedEmail = email.trim().toLowerCase();
  await tx
    .update(user)
    .set({
      name: "—",
      email: `${randomUUID()}@deleted.invalid`,
      emailVerified: false,
      image: null,
      role: null,
      locale: "pt",
      onboardingCompleted: false,
      notificationsEnabled: false,
      planTier: "free",
      anonymizedAt: now,
      updatedAt: now,
    })
    .where(eq(user.id, id));

  await Promise.all([
    tx.delete(session).where(eq(session.userId, id)),
    tx.delete(account).where(eq(account.userId, id)),
    tx.delete(passkey).where(eq(passkey.userId, id)),
    tx.delete(profile).where(eq(profile.userId, id)),
    tx.delete(playerRatings).where(eq(playerRatings.userId, id)),
    tx.delete(playerPublicProfiles).where(eq(playerPublicProfiles.userId, id)),
    tx.delete(playerCareerEntries).where(eq(playerCareerEntries.userId, id)),
    tx
      .delete(playerFollows)
      .where(
        or(eq(playerFollows.followerId, id), eq(playerFollows.followedId, id)),
      ),
    tx
      .delete(players)
      .where(
        or(
          eq(players.userId, id),
          sql`lower(${players.email}) = ${normalizedEmail}`,
        ),
      ),
    tx.delete(teamMembers).where(eq(teamMembers.playerId, id)),
    tx.delete(teamStaff).where(eq(teamStaff.userId, id)),
    tx.delete(clubMembers).where(eq(clubMembers.userId, id)),
    tx.delete(notifications).where(eq(notifications.userId, id)),
    tx.delete(rosterEmailUsage).where(eq(rosterEmailUsage.ownerId, id)),
    tx
      .delete(accountTransferRequests)
      .where(eq(accountTransferRequests.userId, id)),
    tx
      .delete(guestEventOtp)
      .where(sql`lower(${guestEventOtp.email}) = ${normalizedEmail}`),
    tx
      .delete(verification)
      .where(
        inArray(verification.identifier, [
          `sign-in-otp-${normalizedEmail}`,
          `email-verification-otp-${normalizedEmail}`,
          getEmailRateLimitIdentifier(normalizedEmail),
        ]),
      ),
    tx
      .delete(teamOwnershipTransfers)
      .where(
        or(
          eq(teamOwnershipTransfers.fromUserId, id),
          eq(teamOwnershipTransfers.toUserId, id),
          eq(teamOwnershipTransfers.toEmail, normalizedEmail),
        ),
      ),
    tx
      .delete(clubOwnershipTransfers)
      .where(
        or(
          eq(clubOwnershipTransfers.fromUserId, id),
          eq(clubOwnershipTransfers.toUserId, id),
          eq(clubOwnershipTransfers.toEmail, normalizedEmail),
        ),
      ),
    tx
      .update(attendance)
      .set({ guestName: null, guestEmail: null, note: null })
      .where(
        or(
          eq(attendance.playerId, id),
          sql`lower(${attendance.guestEmail}) = ${normalizedEmail}`,
        ),
      ),
    tx
      .update(matchReservations)
      .set({ guestAccessToken: null })
      .where(eq(matchReservations.playerId, id)),
    tx
      .update(eventMessages)
      .set({ text: "", deletedAt: now })
      .where(eq(eventMessages.authorId, id)),
  ]);

  const ownPayments = tx
    .select({ id: payments.id })
    .from(payments)
    .innerJoin(
      matchReservations,
      eq(matchReservations.id, payments.matchReservationId),
    )
    .where(eq(matchReservations.playerId, id));
  await tx
    .update(paymentProofs)
    .set({ notes: null })
    .where(inArray(paymentProofs.paymentId, ownPayments));
}
