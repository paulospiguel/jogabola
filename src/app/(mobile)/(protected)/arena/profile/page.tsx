import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getMyRating } from "@/actions/player-ratings.actions";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { getCachedSession } from "@/lib/get-session";
import { extractAthleteProfileDetails } from "@/lib/profile-details";
import { listMyTeamSummaries } from "@/lib/team-summaries";
import { ProfileContainer } from "./_components/profile-container";

export default async function ArenaProfilePage() {
  const session = await getCachedSession();

  if (!session?.user) {
    redirect("/auth");
  }

  // Teams the user can view (owned ∪ staff ∪ roster) with their role.
  const memberships = await listMyTeamSummaries(session.user.id).catch(
    () => [],
  );

  // Member count per team (single grouped query)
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
        .catch(() => [])
    : [];
  const countByTeam = new Map(counts.map(c => [c.teamId, c.count]));

  const realTeams = memberships.map(m => ({
    id: m.id,
    name: m.name,
    slug: m.slug,
    location: m.location,
    role: m.membershipRole,
    isAthlete: m.isAthlete,
    isOwnerOrStaff: m.canManage,
    // Roster (Plantel) rows only: owner/staff who don't play are not counted.
    memberCount: countByTeam.get(m.id) ?? 0,
  }));

  const [passkeysCount, myRating, userPrefs, profileRow, pendingTransfer] =
    await Promise.all([
      db
        .select()
        .from(schema.passkey)
        .where(eq(schema.passkey.userId, session.user.id))
        .then(res => res.length)
        .catch(() => 0),
      getMyRating().catch(() => null),
      db.query.user
        .findFirst({
          where: eq(schema.user.id, session.user.id),
          columns: { notificationsEnabled: true, locale: true },
        })
        .catch(() => null),
      db.query.profile
        .findFirst({
          where: eq(schema.profile.userId, session.user.id),
          columns: { customFields: true },
        })
        .catch(() => null),
      db.query.accountTransferRequests
        .findFirst({
          where: and(
            eq(schema.accountTransferRequests.userId, session.user.id),
            eq(schema.accountTransferRequests.status, "pending"),
          ),
          columns: {
            id: true,
            newEmail: true,
            createdAt: true,
            expiresAt: true,
          },
          orderBy: [desc(schema.accountTransferRequests.createdAt)],
        })
        .then(row => row ?? null)
        .catch(() => null),
    ]);

  const details = extractAthleteProfileDetails(profileRow?.customFields);

  const rating = myRating
    ? {
        overall: myRating.overall,
        primaryPosition: myRating.primaryPosition,
      }
    : null;

  return (
    <div className="jb-page">
      <div className="jb-page-inner">
        <ProfileContainer
          user={{
            id: session.user.id,
            name: session.user.name || "",
            email: session.user.email,
            image: session.user.image || null,
            emailVerified: Boolean(session.user.emailVerified),
            phone: details.phone ?? undefined,
            bio: details.bio ?? null,
            nationality:
              details.nationality ?? userPrefs?.locale?.toLowerCase() ?? "pt",
            birthDate: details.birthDate ?? null,
            preferredFoot: details.preferredFoot ?? null,
            shirtNumber: details.shirtNumber ?? null,
          }}
          realTeams={realTeams}
          passkeysCount={passkeysCount}
          rating={rating}
          initialNotificationsEnabled={userPrefs?.notificationsEnabled ?? true}
          pendingTransfer={pendingTransfer}
        />
      </div>
    </div>
  );
}
