import { and, count, eq, isNull, ne, or } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import type * as schema from "@/db/schema";
import { attendance, matchSessions } from "@/db/schema";

export const DEFAULT_EVENT_CAPACITY = 14;

export function resolveEffectiveCapacity(
  capacity: number | null | undefined,
): number {
  return capacity != null && capacity > 0 ? capacity : DEFAULT_EVENT_CAPACITY;
}

export type CapacityExecutor = Pick<
  PostgresJsDatabase<typeof schema>,
  | "query"
  | "select"
  | "selectDistinct"
  | "insert"
  | "update"
  | "delete"
  | "execute"
>;

/**
 * Locks the `match_sessions` row FOR UPDATE inside the caller's transaction
 * and determines whether `playerId` receives a `"confirmed"` or `"reserve"`
 * slot without exceeding `capacity`.
 */
export async function resolveAttendanceStatusForCapacity(
  tx: CapacityExecutor,
  eventId: number,
  playerId: string,
  capacity: number | null | undefined,
): Promise<
  typeof ATTENDANCE_STATUS.CONFIRMED | typeof ATTENDANCE_STATUS.RESERVE
> {
  const [lockedSession] = await tx
    .select({
      id: matchSessions.id,
      capacity: matchSessions.capacity,
    })
    .from(matchSessions)
    .where(eq(matchSessions.id, eventId))
    .for("update");

  const [existingSelf] = await tx
    .select({ status: attendance.status })
    .from(attendance)
    .where(
      and(
        eq(attendance.matchSessionId, eventId),
        eq(attendance.playerId, playerId),
      ),
    )
    .limit(1);

  if (existingSelf?.status === ATTENDANCE_STATUS.CONFIRMED) {
    return ATTENDANCE_STATUS.CONFIRMED;
  }

  const rawCapacity =
    lockedSession !== undefined ? lockedSession.capacity : capacity;
  const effectiveCapacity = resolveEffectiveCapacity(rawCapacity);

  const [confirmedRow] = await tx
    .select({ value: count() })
    .from(attendance)
    .where(
      and(
        eq(attendance.matchSessionId, eventId),
        eq(attendance.status, ATTENDANCE_STATUS.CONFIRMED),
        or(isNull(attendance.playerId), ne(attendance.playerId, playerId)),
      ),
    );

  const confirmedCount = Number(confirmedRow?.value ?? 0);
  return confirmedCount < effectiveCapacity
    ? ATTENDANCE_STATUS.CONFIRMED
    : ATTENDANCE_STATUS.RESERVE;
}
