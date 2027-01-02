import { desc, eq, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  attendance,
  attendanceResponses,
  billingSubscriptions,
  clubMembers,
  clubs,
  eventMessages,
  fines,
  matchReportParticipants,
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
  session,
  teamMembers,
  teamMembershipInvitations,
  teamPaymentSettings,
  teamStaff,
  teams as teamsTable,
  user,
} from "@/db/schema";

export function exportPersonalData(userId: string) {
  return db.transaction(
    async tx => {
      const [identity] = await tx
        .select({
          name: user.name,
          email: user.email,
          emailVerified: user.emailVerified,
          locale: user.locale,
          image: user.image,
          notificationsEnabled: user.notificationsEnabled,
          role: user.role,
          createdAt: user.createdAt,
          anonymizedAt: user.anonymizedAt,
        })
        .from(user)
        .where(eq(user.id, userId));
      if (!identity || identity.anonymizedAt) return null;

      const { anonymizedAt: _anonymizedAt, ...account } = identity;
      const email = account.email.trim().toLowerCase();
      const [
        profiles,
        publicProfiles,
        declaredCareer,
        selfAssessment,
        teams,
        staffRoles,
        clubRoles,
        participation,
        billing,
        proofs,
        messages,
        fineRecords,
        responses,
        matchReports,
        following,
        ownedTeams,
        ownedClubs,
        payoutDetails,
        rosterContacts,
        invitations,
        alerts,
        sessions,
        passkeys,
        subscriptions,
      ] = await Promise.all([
        tx
          .select({
            name: profile.name,
            role: profile.role,
            fields: profile.customFields,
          })
          .from(profile)
          .where(eq(profile.userId, userId)),
        tx
          .select({
            handle: playerPublicProfiles.handle,
            isPublic: playerPublicProfiles.isPublic,
            city: playerPublicProfiles.city,
            instagramHandle: playerPublicProfiles.instagramHandle,
            openToTeams: playerPublicProfiles.openToTeams,
          })
          .from(playerPublicProfiles)
          .where(eq(playerPublicProfiles.userId, userId)),
        tx
          .select({
            name: playerCareerEntries.teamName,
            fromYear: playerCareerEntries.startYear,
            toYear: playerCareerEntries.endYear,
          })
          .from(playerCareerEntries)
          .where(eq(playerCareerEntries.userId, userId)),
        tx.select().from(playerRatings).where(eq(playerRatings.userId, userId)),
        tx
          .select({
            teamId: teamMembers.teamId,
            position: teamMembers.position,
            status: teamMembers.status,
            since: teamMembers.createdAt,
          })
          .from(teamMembers)
          .where(eq(teamMembers.playerId, userId)),
        tx
          .select({
            teamId: teamStaff.teamId,
            title: teamStaff.title,
            permissions: teamStaff.permissions,
          })
          .from(teamStaff)
          .where(eq(teamStaff.userId, userId)),
        tx
          .select({ clubId: clubMembers.clubId, role: clubMembers.role })
          .from(clubMembers)
          .where(eq(clubMembers.userId, userId)),
        tx
          .select({
            eventId: attendance.matchSessionId,
            status: attendance.status,
            note: attendance.note,
            guestName: attendance.guestName,
            guestEmail: attendance.guestEmail,
            createdAt: attendance.createdAt,
            updatedAt: attendance.updatedAt,
          })
          .from(attendance)
          .where(eq(attendance.playerId, userId)),
        tx
          .select({
            eventId: matchReservations.matchSessionId,
            paymentId: payments.id,
            amountCents: payments.amountCents,
            currency: payments.currency,
            method: payments.method,
            status: payments.status,
            updatedAt: payments.updatedAt,
          })
          .from(payments)
          .innerJoin(
            matchReservations,
            eq(matchReservations.id, payments.matchReservationId),
          )
          .where(eq(matchReservations.playerId, userId)),
        tx
          .select({
            paymentId: paymentProofs.paymentId,
            notes: paymentProofs.notes,
            createdAt: paymentProofs.createdAt,
          })
          .from(paymentProofs)
          .innerJoin(payments, eq(payments.id, paymentProofs.paymentId))
          .innerJoin(
            matchReservations,
            eq(matchReservations.id, payments.matchReservationId),
          )
          .where(eq(matchReservations.playerId, userId)),
        tx
          .select({
            eventId: eventMessages.matchSessionId,
            text: eventMessages.text,
            createdAt: eventMessages.createdAt,
            deletedAt: eventMessages.deletedAt,
          })
          .from(eventMessages)
          .where(eq(eventMessages.authorId, userId)),
        tx
          .select({
            eventId: fines.matchSessionId,
            amountCents: fines.amountCents,
            currency: fines.currency,
            reason: fines.reason,
            status: fines.status,
            createdAt: fines.createdAt,
          })
          .from(fines)
          .where(eq(fines.playerId, userId)),
        tx
          .select({
            eventId: attendanceResponses.matchSessionId,
            status: attendanceResponses.status,
            source: attendanceResponses.source,
            recordedAt: attendanceResponses.recordedAt,
          })
          .from(attendanceResponses)
          .where(eq(attendanceResponses.playerId, userId)),
        tx
          .select({
            eventId: matchReportParticipants.matchSessionId,
            physicalStatus: matchReportParticipants.physicalStatus,
            goals: matchReportParticipants.goals,
          })
          .from(matchReportParticipants)
          .where(eq(matchReportParticipants.playerId, userId)),
        tx
          .select({ playerId: playerFollows.followedId })
          .from(playerFollows)
          .where(eq(playerFollows.followerId, userId)),
        tx
          .select({
            teamId: teamsTable.id,
            name: teamsTable.name,
            archivedAt: teamsTable.archivedAt,
          })
          .from(teamsTable)
          .where(eq(teamsTable.ownerId, userId)),
        tx
          .select({
            clubId: clubs.id,
            name: clubs.name,
            archivedAt: clubs.archivedAt,
          })
          .from(clubs)
          .where(eq(clubs.ownerId, userId)),
        tx
          .select({
            teamId: teamPaymentSettings.teamId,
            mbwayPhone: teamPaymentSettings.mbwayPhone,
            mbwayName: teamPaymentSettings.mbwayName,
            transferIban: teamPaymentSettings.transferIban,
            transferName: teamPaymentSettings.transferName,
            cashInstructions: teamPaymentSettings.cashInstructions,
          })
          .from(teamPaymentSettings)
          .innerJoin(teamsTable, eq(teamsTable.id, teamPaymentSettings.teamId))
          .where(eq(teamsTable.ownerId, userId)),
        tx
          .select({
            teamId: players.teamId,
            name: players.displayName,
            email: players.email,
            position: players.position,
            experience: players.experience,
          })
          .from(players)
          .where(
            or(
              eq(players.userId, userId),
              sql`lower(${players.email}) = ${email}`,
            ),
          ),
        // Without the token digest: the export never carries a credential.
        tx
          .select({
            teamId: teamMembershipInvitations.teamId,
            kind: teamMembershipInvitations.kind,
            name: teamMembershipInvitations.name,
            email: teamMembershipInvitations.email,
            createdAt: teamMembershipInvitations.createdAt,
            acceptedAt: teamMembershipInvitations.acceptedAt,
          })
          .from(teamMembershipInvitations)
          .where(
            or(
              eq(teamMembershipInvitations.acceptedBy, userId),
              sql`lower(${teamMembershipInvitations.email}) = ${email}`,
            ),
          ),
        tx
          .select({
            type: notifications.type,
            title: notifications.title,
            message: notifications.message,
            read: notifications.read,
            createdAt: notifications.createdAt,
          })
          .from(notifications)
          .where(eq(notifications.userId, userId))
          .orderBy(desc(notifications.createdAt)),
        tx
          .select({
            ipAddress: session.ipAddress,
            userAgent: session.userAgent,
            createdAt: session.createdAt,
            expiresAt: session.expiresAt,
          })
          .from(session)
          .where(eq(session.userId, userId)),
        tx
          .select({ name: passkey.name, createdAt: passkey.createdAt })
          .from(passkey)
          .where(eq(passkey.userId, userId)),
        tx
          .select({
            plan: billingSubscriptions.planTier,
            interval: billingSubscriptions.interval,
            status: billingSubscriptions.status,
            currentPeriodEnd: billingSubscriptions.currentPeriodEnd,
            cancelAtPeriodEnd: billingSubscriptions.cancelAtPeriodEnd,
          })
          .from(billingSubscriptions)
          .where(eq(billingSubscriptions.userId, userId)),
      ]);

      return {
        formatVersion: 1,
        exportedAt: new Date().toISOString(),
        account,
        profile: profiles[0] ?? null,
        publicProfile: publicProfiles[0] ?? null,
        declaredCareer,
        selfAssessment: selfAssessment[0] ?? null,
        teamMemberships: teams,
        staffRoles,
        clubMemberships: clubRoles,
        participation,
        payments: billing,
        proofRecords: proofs,
        messages,
        fines: fineRecords,
        attendanceResponses: responses,
        matchReports,
        following,
        ownedTeams,
        ownedClubs,
        payoutDetails,
        rosterContacts,
        invitations,
        notifications: alerts,
        sessions,
        passkeys,
        subscription: subscriptions[0] ?? null,
      };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}
