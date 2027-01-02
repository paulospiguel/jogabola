import { randomUUID } from "node:crypto";
import {
  and,
  asc,
  eq,
  gt,
  inArray,
  isNull,
  notInArray,
  or,
  sql,
} from "drizzle-orm";
import { removeDuplicateInvitations } from "@/db/queries/event-invitations";
import { releaseUnpaidReservation } from "@/db/queries/event-reservations";
import { promoteEventWaitlist } from "@/db/queries/event-waitlist";
import {
  lockTeamForWrite,
  type TeamWriteTransaction,
} from "@/db/queries/team-authz";
import {
  account,
  accountTransferRequests,
  attendance,
  attendanceResponses,
  billingCustomers,
  billingSubscriptions,
  clubMembers,
  clubOwnershipTransfers,
  eventMessages,
  guestEventOtp,
  matchReservations,
  matchSessions,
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
  teamMembershipInvitations,
  teamOwnershipTransfers,
  teamPaymentSettings,
  teamStaff,
  teams,
  user,
  verification,
} from "@/db/schema";
import { getEmailRateLimitIdentifier } from "@/lib/auth-otp-rate-limit";

/** Archived teams keep their history, not the phone, IBAN or name of the owner. */
export async function eraseOwnedPayoutDetails(
  tx: TeamWriteTransaction,
  ownerId: string,
) {
  await tx
    .update(teamPaymentSettings)
    .set({
      stripeEnabled: false,
      stripeAccountId: null,
      mbwayEnabled: false,
      mbwayPhone: null,
      mbwayName: null,
      cashInstructions: null,
      transferEnabled: false,
      transferIban: null,
      transferName: null,
      updatedAt: new Date(),
    })
    .where(
      inArray(
        teamPaymentSettings.teamId,
        tx
          .select({ id: teams.id })
          .from(teams)
          .where(eq(teams.ownerId, ownerId)),
      ),
    );
}

/** Gives back places in future events, so a removed account does not hold one. */
export async function releaseUpcomingPlaces(
  tx: TeamWriteTransaction,
  userId: string,
): Promise<number[]> {
  const upcoming = await tx
    .select({ id: matchSessions.id, teamId: matchSessions.teamId })
    .from(attendance)
    .innerJoin(matchSessions, eq(matchSessions.id, attendance.matchSessionId))
    .where(
      and(
        eq(attendance.playerId, userId),
        gt(matchSessions.startsAt, new Date()),
        notInArray(matchSessions.status, [
          "cancelled",
          "canceled",
          "completed",
        ]),
      ),
    )
    .orderBy(asc(matchSessions.teamId), asc(matchSessions.id));

  for (const { id, teamId } of upcoming) {
    // One transaction connection: teams are locked in a fixed order to avoid deadlocks.
    // react-doctor-disable-next-line react-doctor/async-await-in-loop
    await lockTeamForWrite(tx, teamId);
    const [event] = await tx
      .select()
      .from(matchSessions)
      .where(eq(matchSessions.id, id))
      .for("update");
    if (!event) continue;
    const [removed] = await tx
      .delete(attendance)
      .where(
        and(eq(attendance.matchSessionId, id), eq(attendance.playerId, userId)),
      )
      .returning({
        status: attendance.status,
        guestEmail: attendance.guestEmail,
      });
    if (!removed) continue;
    await removeDuplicateInvitations(tx, id, userId, removed.guestEmail);
    // Recorded without the usual staff notification, which carries the name.
    await tx.insert(attendanceResponses).values({
      matchSessionId: id,
      attendanceId: null,
      playerId: userId,
      actorId: userId,
      source: "self",
      status: "cancelled",
    });
    await releaseUnpaidReservation(tx, id, userId);
    if (removed.status === "confirmed") await promoteEventWaitlist(tx, event);
  }
  return upcoming.map(event => event.id);
}

/** Removes the billing link. Returns the Stripe customer still to be closed. */
export async function eraseBillingLink(
  tx: TeamWriteTransaction,
  userId: string,
): Promise<string | null> {
  const [customer] = await tx
    .delete(billingCustomers)
    .where(eq(billingCustomers.userId, userId))
    .returning({ stripeCustomerId: billingCustomers.stripeCustomerId });
  await tx
    .delete(billingSubscriptions)
    .where(eq(billingSubscriptions.userId, userId));
  return customer?.stripeCustomerId ?? null;
}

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
      .update(teamMembershipInvitations)
      .set({
        email: "",
        name: "",
        revokedAt: sql`case when ${isNull(teamMembershipInvitations.acceptedAt)}
          then coalesce(${teamMembershipInvitations.revokedAt}, ${now.toISOString()}::timestamptz)
          else ${teamMembershipInvitations.revokedAt} end`,
      })
      .where(
        or(
          eq(teamMembershipInvitations.acceptedBy, id),
          sql`lower(${teamMembershipInvitations.email}) = ${normalizedEmail}`,
        ),
      ),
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
