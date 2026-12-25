import { and, count, desc, eq, lt, notInArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  attendance,
  matchSessions,
  playerCareerEntries,
  playerFollows,
  playerPublicProfiles,
  playerRatings,
  profile,
  teamMembers,
  teams,
  user,
} from "@/db/schema";
import { getPublishBlocker } from "@/lib/player-profile";
import {
  calculateAgeFromBirthDate,
  extractAthleteProfileDetails,
} from "@/lib/profile-details";

export async function getCareerEntries(userId: string) {
  return db
    .select({
      id: playerCareerEntries.id,
      teamName: playerCareerEntries.teamName,
      startYear: playerCareerEntries.startYear,
      endYear: playerCareerEntries.endYear,
    })
    .from(playerCareerEntries)
    .where(eq(playerCareerEntries.userId, userId))
    .orderBy(
      sql`${playerCareerEntries.endYear} desc nulls first`,
      desc(playerCareerEntries.startYear),
    );
}

/** Roster teams plus past confirmed matches per team. */
export async function getVerifiedHistory(userId: string) {
  const [memberships, played] = await Promise.all([
    db
      .select({ teamId: teams.id, teamName: teams.name })
      .from(teamMembers)
      .innerJoin(teams, eq(teams.id, teamMembers.teamId))
      .where(eq(teamMembers.playerId, userId)),
    db
      .select({
        teamId: teams.id,
        teamName: teams.name,
        matches: count(),
        firstYear: sql<number>`extract(year from min(${matchSessions.startsAt}))::int`,
      })
      .from(attendance)
      .innerJoin(matchSessions, eq(matchSessions.id, attendance.matchSessionId))
      .innerJoin(teams, eq(teams.id, matchSessions.teamId))
      .where(
        and(
          eq(attendance.playerId, userId),
          eq(attendance.status, "confirmed"),
          notInArray(matchSessions.status, ["cancelled", "canceled"]),
          lt(matchSessions.startsAt, new Date()),
        ),
      )
      .groupBy(teams.id, teams.name),
  ]);

  const byTeam = new Map<
    number,
    { teamName: string; matches: number; since: number | null }
  >();
  for (const row of memberships) {
    byTeam.set(row.teamId, {
      teamName: row.teamName,
      matches: 0,
      since: null,
    });
  }
  for (const row of played) {
    byTeam.set(row.teamId, {
      teamName: row.teamName,
      matches: row.matches,
      since: row.firstYear,
    });
  }
  return [...byTeam.entries()]
    .map(([teamId, value]) => ({ teamId, ...value }))
    .sort((a, b) => b.matches - a.matches);
}

/**
 * Everything the public page may show, and nothing else (ADR 0008).
 * Returns null when the handle does not exist or the profile is closed to
 * this viewer, so callers cannot tell the two apart.
 */
export async function getPublicPlayerProfile(
  handle: string,
  viewerId: string | null,
) {
  const [row] = await db
    .select({
      settings: playerPublicProfiles,
      name: user.name,
      image: user.image,
      customFields: profile.customFields,
    })
    .from(playerPublicProfiles)
    .innerJoin(user, eq(user.id, playerPublicProfiles.userId))
    .leftJoin(profile, eq(profile.userId, user.id))
    .where(eq(playerPublicProfiles.handle, handle))
    .limit(1);

  if (!row) return null;

  const { settings } = row;
  const details = extractAthleteProfileDetails(row.customFields);
  const isPublished =
    settings.isPublic && getPublishBlocker(details.birthDate) === null;
  const isOwner = viewerId === settings.userId;
  if (!isPublished && !isOwner) return null;

  const [rating, followers, following, viewerFollow, verified, career] =
    await Promise.all([
      db
        .select()
        .from(playerRatings)
        .where(eq(playerRatings.userId, settings.userId))
        .limit(1)
        .then(rows => rows[0] ?? null),
      db
        .select({ total: count() })
        .from(playerFollows)
        .where(eq(playerFollows.followedId, settings.userId))
        .then(rows => rows[0]?.total ?? 0),
      db
        .select({ total: count() })
        .from(playerFollows)
        .where(eq(playerFollows.followerId, settings.userId))
        .then(rows => rows[0]?.total ?? 0),
      viewerId && !isOwner
        ? db
            .select({ followerId: playerFollows.followerId })
            .from(playerFollows)
            .where(
              and(
                eq(playerFollows.followerId, viewerId),
                eq(playerFollows.followedId, settings.userId),
              ),
            )
            .limit(1)
            .then(rows => rows.length > 0)
        : false,
      settings.showVerifiedHistory ? getVerifiedHistory(settings.userId) : [],
      getCareerEntries(settings.userId),
    ]);

  return {
    handle: settings.handle,
    isPublished,
    isOwner,
    isFollowing: viewerFollow,
    name: row.name,
    image: row.image,
    bio: details.bio ?? null,
    nationality: details.nationality ?? null,
    preferredFoot: details.preferredFoot ?? null,
    shirtNumber: details.shirtNumber ?? null,
    age: calculateAgeFromBirthDate(details.birthDate),
    city: settings.city,
    instagramHandle: settings.instagramHandle,
    socialLinks: details.socialLinks ?? null,
    openToTeams: settings.openToTeams,
    rating: rating
      ? {
          overall: rating.overall,
          primaryPosition: rating.primaryPosition,
          secondaryPosition: rating.secondaryPosition,
          pace: rating.pace,
          finishing: rating.finishing,
          passing: rating.passing,
          technique: rating.technique,
          defense: rating.defense,
          physical: rating.physical,
          goalkeeping: rating.goalkeeping,
        }
      : null,
    followers,
    following,
    verified,
    career,
  };
}

export type PublicPlayerProfile = NonNullable<
  Awaited<ReturnType<typeof getPublicPlayerProfile>>
>;
