import { and, eq, inArray, isNull, max, ne, or } from "drizzle-orm";
import { currentEventAttendance } from "@/db/queries/event-invitations";
import {
  attendance,
  eventCallupDeliveries,
  notifications,
  user,
} from "@/db/schema";
import { callupText } from "@/lib/callup-messages";
import type { CapacityExecutor } from "@/lib/event-capacity";
import { hasEventEnded } from "@/lib/event-time";
import { eventNotificationParams } from "@/lib/notification-text";

type Delivery = typeof eventCallupDeliveries.$inferInsert;
type CallupEvent = {
  id: number;
  shareToken: string;
  teamId: number;
  title: string;
  startsAt: Date;
  location: string;
};

export async function queueCallupDeliveries(
  tx: CapacityExecutor,
  event: CallupEvent,
  input: {
    attendanceIds: number[];
    kind: Delivery["kind"];
    requestedBy?: string;
    generation?: number;
  },
) {
  const { attendanceIds, kind, requestedBy, generation } = input;
  if (!attendanceIds.length) return 0;
  const inserted = await tx
    .insert(eventCallupDeliveries)
    .values(
      attendanceIds.map(attendanceId => ({
        attendanceId,
        kind,
        requestedBy,
        generation,
      })),
    )
    .onConflictDoNothing()
    .returning({ attendanceId: eventCallupDeliveries.attendanceId });
  if (!inserted.length) return 0;

  const recipients = await tx
    .selectDistinct({ id: user.id, locale: user.locale })
    .from(attendance)
    .innerJoin(user, eq(attendance.playerId, user.id))
    .where(
      and(
        inArray(
          attendance.id,
          inserted.map(row => row.attendanceId),
        ),
        eq(user.notificationsEnabled, true),
      ),
    );
  const notices = await Promise.all(
    recipients.map(async row => {
      const text = await callupText(row.locale, kind, event);
      return {
        userId: row.id,
        type:
          kind === "promotion"
            ? "attendance_reserve_promoted"
            : `callup_${kind}`,
        title: text.title,
        message: `${text.message} ${text.details}`,
        metadata: {
          eventId: event.id,
          eventSlug: event.shareToken,
          teamId: event.teamId,
          audience: "player",
          params: eventNotificationParams(event),
        },
      };
    }),
  );
  if (notices.length) await tx.insert(notifications).values(notices);
  return inserted.length;
}

/** People who still count on the event: awaiting a reply, confirmed or queued. */
export const EXPECTED_STATUSES = [
  "pending",
  "invited",
  "confirmed",
  "reserve",
] as const;

/** Guests are included by email; accounts that muted notices are left out. */
export async function eventChangeRecipients(
  tx: CapacityExecutor,
  eventId: number,
  actorId: string,
) {
  const rows = await tx
    .select({
      id: attendance.id,
      userId: attendance.playerId,
      locale: user.locale,
      accountEmail: user.email,
      guestEmail: attendance.guestEmail,
    })
    .from(attendance)
    .leftJoin(user, eq(user.id, attendance.playerId))
    .where(
      and(
        currentEventAttendance(eventId),
        inArray(attendance.status, [...EXPECTED_STATUSES]),
        or(isNull(attendance.playerId), ne(attendance.playerId, actorId)),
        or(isNull(user.id), eq(user.notificationsEnabled, true)),
      ),
    );
  return rows.map(({ accountEmail, guestEmail, ...row }) => ({
    ...row,
    email: accountEmail ?? guestEmail,
  }));
}

/**
 * Tell everyone who still counts on the event that its date or place changed,
 * or that it is off. The caller holds the event lock and passes the new row.
 */
export async function queueEventChange(
  tx: CapacityExecutor,
  event: CallupEvent & { endsAt: Date | null; status: string },
  { kind, actorId }: { kind: "changed" | "cancelled"; actorId: string },
) {
  const cancelled = ["cancelled", "canceled"].includes(event.status);
  if (hasEventEnded(event) || cancelled !== (kind === "cancelled")) return 0;
  const rows = await eventChangeRecipients(tx, event.id, actorId);
  const attendanceIds = rows.map(row => row.id);
  if (!attendanceIds.length) return 0;
  // The email reads the event when it is sent, so an older notice is redundant.
  await tx
    .update(eventCallupDeliveries)
    .set({ finishedAt: new Date() })
    .where(
      and(
        inArray(eventCallupDeliveries.attendanceId, attendanceIds),
        inArray(eventCallupDeliveries.kind, ["changed", "cancelled"]),
        isNull(eventCallupDeliveries.finishedAt),
      ),
    );
  // Every change is announced, even two within the same second.
  const [latest] = await tx
    .select({ generation: max(eventCallupDeliveries.generation) })
    .from(eventCallupDeliveries)
    .where(
      and(
        inArray(eventCallupDeliveries.attendanceId, attendanceIds),
        eq(eventCallupDeliveries.kind, kind),
      ),
    );
  return queueCallupDeliveries(tx, event, {
    attendanceIds,
    kind,
    requestedBy: actorId,
    generation: (latest?.generation ?? 0) + 1,
  });
}
