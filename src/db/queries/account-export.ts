import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import {
  attendance,
  clubMembers,
  eventMessages,
  matchReservations,
  paymentProofs,
  payments,
  playerCareerEntries,
  playerPublicProfiles,
  playerRatings,
  profile,
  teamMembers,
  teamStaff,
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
      const [
        profiles,
        publicProfiles,
        declaredCareer,
        selfAssessment,
        teams,
        staffRoles,
        clubs,
        participation,
        billing,
        proofs,
        messages,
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
        clubMemberships: clubs,
        participation,
        payments: billing,
        proofRecords: proofs,
        messages,
      };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}
