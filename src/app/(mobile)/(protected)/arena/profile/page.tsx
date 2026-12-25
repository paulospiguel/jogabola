import { and, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getMyRating } from "@/actions/player-ratings.actions";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { getCachedSession } from "@/lib/get-session";
import { getPublishBlocker } from "@/lib/player-profile";
import { extractAthleteProfileDetails } from "@/lib/profile-details";
import { listMyTeamSummaries } from "@/lib/team-summaries";
import { ProfileContainer } from "./_components/profile-container";

export default async function ArenaProfilePage() {
  const session = await getCachedSession();

  if (!session?.user) {
    redirect("/auth");
  }

  // Teams the user can view (owned ∪ staff ∪ roster) with their role.
  const memberships = await listMyTeamSummaries(session.user.id);

  // Keep the total in sync with getTeamSquad, including unregistered players.
  const teamIds = memberships.map(m => m.id);
  const counts = teamIds.length
    ? await db
        .select({
          teamId: schema.teamMembers.teamId,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.teamMembers)
        .where(inArray(schema.teamMembers.teamId, teamIds))
        .groupBy(schema.teamMembers.teamId)
    : [];
  const countByTeam = new Map(counts.map(c => [c.teamId, c.count]));

  if (teamIds.length) {
    const guests = await db
      .select({
        teamId: schema.players.teamId,
        count: sql<number>`count(*)::int`,
      })
      .from(schema.players)
      .where(
        and(
          inArray(schema.players.teamId, teamIds),
          isNull(schema.players.userId),
        ),
      )
      .groupBy(schema.players.teamId);
    for (const row of guests)
      if (row.teamId != null)
        countByTeam.set(
          row.teamId,
          (countByTeam.get(row.teamId) ?? 0) + row.count,
        );
  }
  const realTeams = memberships.map(m => ({
    id: m.id,
    name: m.name,
    slug: m.slug,
    location: m.location,
    logoUrl: m.logoUrl ?? null,
    role: m.membershipRole,
    staffTitle: m.staffTitle,
    isAthlete: m.isAthlete,
    isOwnerOrStaff: m.canManage,
    memberCount: countByTeam.get(m.id) ?? 0,
  }));

  const [passkeysCount, myRating, publication, profileRow, pendingTransfer] =
    await Promise.all([
      db
        .select({ id: schema.passkey.id })
        .from(schema.passkey)
        .where(eq(schema.passkey.userId, session.user.id))
        .then(res => res.length),
      getMyRating(),
      db.query.playerPublicProfiles.findFirst({
        where: eq(schema.playerPublicProfiles.userId, session.user.id),
        columns: { isPublic: true },
      }),
      db.query.profile.findFirst({
        where: eq(schema.profile.userId, session.user.id),
        columns: { customFields: true },
      }),
      db.query.accountTransferRequests
        .findFirst({
          where: and(
            eq(schema.accountTransferRequests.userId, session.user.id),
            eq(schema.accountTransferRequests.status, "pending"),
            gt(schema.accountTransferRequests.expiresAt, new Date()),
          ),
          columns: {
            id: true,
            newEmail: true,
            createdAt: true,
            expiresAt: true,
          },
          orderBy: [desc(schema.accountTransferRequests.createdAt)],
        })
        .then(row => row ?? null),
    ]);

  const details = extractAthleteProfileDetails(profileRow?.customFields);

  return (
    <ProfileContainer
      published={Boolean(
        publication?.isPublic && !getPublishBlocker(details.birthDate),
      )}
      user={{
        id: session.user.id,
        name: session.user.name || "",
        email: session.user.email,
        image: session.user.image || null,
        emailVerified: Boolean(session.user.emailVerified),
        phone: details.phone ?? undefined,
        bio: details.bio ?? null,
        nationality: details.nationality ?? null,
        birthDate: details.birthDate ?? null,
        preferredFoot: details.preferredFoot ?? null,
        shirtNumber: details.shirtNumber ?? null,
      }}
      realTeams={realTeams}
      passkeysCount={passkeysCount}
      rating={myRating}
      pendingTransfer={pendingTransfer}
    />
  );
}
