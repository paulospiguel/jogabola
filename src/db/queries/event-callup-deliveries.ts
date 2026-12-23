import { and, eq, inArray } from "drizzle-orm";
import {
  attendance,
  eventCallupDeliveries,
  notifications,
  user,
} from "@/db/schema";
import { callupMessages } from "@/lib/callup-messages";
import type { CapacityExecutor } from "@/lib/event-capacity";

type Delivery = typeof eventCallupDeliveries.$inferInsert;
type CallupEvent = {
  id: number;
  shareToken: string;
  teamId: number;
  title: string;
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
      const t = await callupMessages(row.locale);
      return {
        userId: row.id,
        type:
          kind === "promotion"
            ? "attendance_reserve_promoted"
            : `callup_${kind}`,
        title: t(`${kind}Title`, { title: event.title }),
        message: t(`${kind}Body`, { title: event.title }),
        metadata: {
          eventId: event.id,
          eventSlug: event.shareToken,
          teamId: event.teamId,
          audience: "player",
        },
      };
    }),
  );
  if (notices.length) await tx.insert(notifications).values(notices);
  return inserted.length;
}
