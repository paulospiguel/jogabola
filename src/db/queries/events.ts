import {
  and,
  desc,
  eq,
  getTableColumns,
  gte,
  lt,
  notInArray,
} from "drizzle-orm";
import { db } from "@/db/client";
import { attendance, matchSessions, teams, user } from "@/db/schema";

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
  agenda?: boolean;
  limit?: number;
  upcomingOnly?: boolean;
  teamId?: number | string;
}) {
  const { limit = 10, upcomingOnly = true, teamId } = options ?? {};
  // Page both sides of "now" independently so long histories cannot hide the next game.
  if (options?.agenda && teamId) {
    const now = new Date();
    const team = eq(matchSessions.teamId, Number(teamId));
    const select = () =>
      db
        .select({
          ...getTableColumns(matchSessions),
          confirmedCount: db.$count(
            attendance,
            and(
              eq(attendance.matchSessionId, matchSessions.id),
              eq(attendance.status, "confirmed"),
            ),
          ),
        })
        .from(matchSessions);
    const [future, past] = await Promise.all([
      select()
        .where(
          and(
            team,
            gte(matchSessions.startsAt, now),
            notInArray(matchSessions.status, ["cancelled", "canceled"]),
          ),
        )
        .orderBy(matchSessions.startsAt, matchSessions.id)
        .limit(limit),
      select()
        .where(and(team, lt(matchSessions.startsAt, now)))
        .orderBy(desc(matchSessions.startsAt), desc(matchSessions.id))
        .limit(limit),
    ]);
    return [...future, ...past];
  }
  const conditions = [];
  if (teamId) conditions.push(eq(matchSessions.teamId, Number(teamId)));
  if (upcomingOnly)
    conditions.push(
      gte(matchSessions.startsAt, new Date()),
      notInArray(matchSessions.status, ["cancelled", "canceled"]),
    );

  return db
    .select()
    .from(matchSessions)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(matchSessions.startsAt, matchSessions.id)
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
