import { and, eq, gte } from "drizzle-orm";
import { db } from "@/db/client";
import { matchSessions, teams, user } from "@/db/schema";

export interface EventOrganizerInfo {
  teamId: number;
  teamName: string;
  teamLogoUrl: string | null;
  teamLocation: string | null;
  ownerId: string | null;
  ownerName: string | null;
  ownerImage: string | null;
  ownerVerified: boolean;
}

export async function queryEventOrganizerByTeamId(
  teamId: number,
): Promise<EventOrganizerInfo | null> {
  const [row] = await db
    .select({
      teamId: teams.id,
      teamName: teams.name,
      teamLogoUrl: teams.logoUrl,
      teamLocation: teams.location,
      ownerId: user.id,
      ownerName: user.name,
      ownerImage: user.image,
      ownerVerified: user.emailVerified,
    })
    .from(teams)
    .leftJoin(user, eq(teams.ownerId, user.id))
    .where(eq(teams.id, teamId))
    .limit(1);

  if (!row) return null;

  return {
    teamId: row.teamId,
    teamName: row.teamName,
    teamLogoUrl: row.teamLogoUrl ?? null,
    teamLocation: row.teamLocation ?? null,
    ownerId: row.ownerId ?? null,
    ownerName: row.ownerName ?? null,
    ownerImage: row.ownerImage ?? null,
    ownerVerified: Boolean(row.ownerVerified),
  };
}

export async function queryEvents(options?: {
  limit?: number;
  upcomingOnly?: boolean;
  teamId?: number | string;
}) {
  const { limit = 10, upcomingOnly = true, teamId } = options ?? {};
  const conditions = [];
  if (teamId) conditions.push(eq(matchSessions.teamId, Number(teamId)));
  if (upcomingOnly) conditions.push(gte(matchSessions.startsAt, new Date()));

  return db
    .select()
    .from(matchSessions)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(matchSessions.startsAt)
    .limit(limit);
}

export async function queryEventById(id: number) {
  const [event] = await db
    .select()
    .from(matchSessions)
    .where(eq(matchSessions.id, id))
    .limit(1);
  return event ?? null;
}

export async function queryEventByIdOrSlug(idOrSlug: number | string) {
  const [event] = await db
    .select()
    .from(matchSessions)
    .where(
      typeof idOrSlug === "number" || !Number.isNaN(Number(idOrSlug))
        ? eq(matchSessions.id, Number(idOrSlug))
        : eq(matchSessions.slug, String(idOrSlug)),
    )
    .limit(1);
  return event ?? null;
}
