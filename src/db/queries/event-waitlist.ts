import { and, asc, count, eq, ne, sql } from "drizzle-orm";
import { recordAttendanceResponse } from "@/db/queries/attendance-responses";
import { queueCallupDeliveries } from "@/db/queries/event-callup-deliveries";
import { reserveEventPlace } from "@/db/queries/event-reservations";
import { attendance, type matchSessions } from "@/db/schema";
import {
  type CapacityExecutor,
  resolveEffectiveCapacity,
} from "@/lib/event-capacity";
import {
  emailBelongsToTeamRoster,
  userBelongsToTeamRoster,
} from "@/lib/event-roster-access";
import { hasEventEnded } from "@/lib/event-time";
import { hasPendingFines } from "@/lib/fines";

type Event = Pick<
  typeof matchSessions.$inferSelect,
  | "id"
  | "teamId"
  | "title"
  | "location"
  | "shareToken"
  | "capacity"
  | "startsAt"
  | "endsAt"
  | "rosterOnly"
  | "rosterPriorityHours"
  | "status"
>;

const queueOrder = sql`coalesce(${attendance.waitlistedAt}, ${attendance.createdAt})`;

function rosterPriorityOpen(event: Event) {
  const priorityHours = event.rosterPriorityHours ?? 0;
  return (
    priorityHours <= 0 ||
    Date.now() >= event.startsAt.getTime() - priorityHours * 3_600_000
  );
}

/** Caller must hold a row lock on the event before changing attendance. */
export async function promoteEventWaitlist(
  tx: CapacityExecutor,
  event: Event,
  skipId?: number,
) {
  if (
    hasEventEnded(event) ||
    ["cancelled", "canceled", "completed"].includes(event.status)
  )
    return 0;
  const [confirmed] = await tx
    .select({ count: count() })
    .from(attendance)
    .where(
      and(
        eq(attendance.matchSessionId, event.id),
        eq(attendance.status, "confirmed"),
      ),
    );
  const vacancies = resolveEffectiveCapacity(event.capacity) - confirmed.count;
  if (vacancies <= 0) return 0;
  const queue = await tx
    .select({
      id: attendance.id,
      playerId: attendance.playerId,
      guestEmail: attendance.guestEmail,
    })
    .from(attendance)
    .where(
      and(
        eq(attendance.matchSessionId, event.id),
        eq(attendance.status, "reserve"),
        skipId === undefined ? undefined : ne(attendance.id, skipId),
      ),
    )
    .orderBy(asc(queueOrder), asc(attendance.id));

  let promoted = 0;
  for (const entry of queue) {
    if (
      entry.playerId &&
      (await hasPendingFines(entry.playerId, event.teamId, tx))
    )
      continue;
    if (event.rosterOnly || !rosterPriorityOpen(event)) {
      const roster = entry.guestEmail
        ? await emailBelongsToTeamRoster(event.teamId, entry.guestEmail, tx)
        : Boolean(
            entry.playerId &&
              (await userBelongsToTeamRoster(event.teamId, entry.playerId, tx)),
          );
      if (!roster) continue;
    }

    await tx
      .update(attendance)
      .set({
        status: "confirmed",
        waitlistedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(attendance.id, entry.id));
    if (entry.playerId) await reserveEventPlace(tx, event.id, entry.playerId);
    const { id: generation } = await recordAttendanceResponse(tx, {
      eventId: event.id,
      attendanceId: entry.id,
      playerId: entry.playerId,
      actorId: null,
      source: "waitlist",
      status: "confirmed",
    });
    await queueCallupDeliveries(tx, event, {
      attendanceIds: [entry.id],
      kind: "promotion",
      generation,
    });
    promoted++;
    if (promoted >= vacancies) break;
  }
  return promoted;
}

export async function getWaitlistPosition(
  tx: CapacityExecutor,
  eventId: number,
  playerId: string,
) {
  const rows = await tx
    .select({ playerId: attendance.playerId })
    .from(attendance)
    .where(
      and(
        eq(attendance.matchSessionId, eventId),
        eq(attendance.status, "reserve"),
      ),
    )
    .orderBy(asc(queueOrder), asc(attendance.id));
  const index = rows.findIndex(row => row.playerId === playerId);
  return index < 0 ? null : index + 1;
}
