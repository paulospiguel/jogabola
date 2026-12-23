import { and, eq, inArray, isNull } from "drizzle-orm";
import { attendance, players, teamMembers, user } from "@/db/schema";
import type { CapacityExecutor } from "@/lib/event-capacity";
import { normalizeRosterEmail } from "@/lib/event-roster-access";

type InviteTarget =
  | { id: string; name: string; playerId: string; email: string }
  | { id: string; name: string; playerId?: undefined; email: string };

export async function rosterInviteTargets(
  tx: CapacityExecutor,
  teamId: number,
  ids?: string[],
): Promise<InviteTarget[]> {
  if (ids && !ids.length) return [];
  const [accounts, contacts] = await Promise.all([
    tx
      .select({ id: user.id, name: user.name, email: user.email })
      .from(teamMembers)
      .innerJoin(user, eq(teamMembers.playerId, user.id))
      .where(
        and(
          eq(teamMembers.teamId, teamId),
          ids ? inArray(user.id, ids) : undefined,
        ),
      ),
    tx
      .select({
        id: players.id,
        name: players.displayName,
        email: players.email,
      })
      .from(players)
      .where(
        and(
          eq(players.teamId, teamId),
          isNull(players.userId),
          ids ? inArray(players.id, ids) : undefined,
        ),
      ),
  ]);
  return [
    ...accounts.map(row => ({ ...row, playerId: row.id })),
    ...contacts.flatMap(row =>
      row.email ? [{ ...row, email: row.email }] : [],
    ),
  ];
}

export async function missingRosterInvitations(
  tx: CapacityExecutor,
  eventId: number,
  targets: InviteTarget[],
) {
  if (!targets.length) return [];
  const existing = await tx
    .select({
      playerId: attendance.playerId,
      guestEmail: attendance.guestEmail,
      accountEmail: user.email,
    })
    .from(attendance)
    .leftJoin(user, eq(attendance.playerId, user.id))
    .where(eq(attendance.matchSessionId, eventId));
  const invitedIds = new Set(existing.map(row => row.playerId));
  const invitedEmails = new Set(
    existing.flatMap(row =>
      [row.accountEmail, row.guestEmail].flatMap(email =>
        email ? [normalizeRosterEmail(email)] : [],
      ),
    ),
  );
  return targets.filter(target => {
    const email = normalizeRosterEmail(target.email);
    if (invitedIds.has(target.playerId ?? null) && target.playerId)
      return false;
    if (invitedEmails.has(email)) return false;
    invitedEmails.add(email);
    return true;
  });
}

export async function insertCallupAttendance(
  tx: CapacityExecutor,
  eventId: number,
  targets: InviteTarget[],
) {
  if (!targets.length) return [];
  return tx
    .insert(attendance)
    .values(
      targets.map(target => ({
        matchSessionId: eventId,
        status: "pending",
        ...(target.playerId
          ? { playerId: target.playerId }
          : {
              guestName: target.name,
              guestEmail: normalizeRosterEmail(target.email),
            }),
      })),
    )
    .onConflictDoNothing()
    .returning({ id: attendance.id });
}
