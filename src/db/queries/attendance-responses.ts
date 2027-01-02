import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import {
  attendance,
  attendanceResponses,
  matchSessions,
  notifications,
  teamStaff,
  teams,
  user,
} from "@/db/schema";
import { callupMessages } from "@/lib/callup-messages";
import type { CapacityExecutor } from "@/lib/event-capacity";

type ResponseInput = {
  eventId: number;
  attendanceId: number | null;
  playerId: string | null;
  actorId: string | null;
  source: typeof attendanceResponses.$inferInsert.source;
  status: string;
};

/**
 * Give up a confirmed or waitlisted place. The row stays as a "not going" reply,
 * so the athlete, the owner and the notification all tell the same story.
 */
export async function giveUpEventPlace(
  tx: CapacityExecutor,
  eventId: number,
  playerId: string,
) {
  const [held] = await tx
    .select({
      id: attendance.id,
      status: attendance.status,
      guestEmail: attendance.guestEmail,
    })
    .from(attendance)
    .where(
      and(
        eq(attendance.matchSessionId, eventId),
        eq(attendance.playerId, playerId),
        inArray(attendance.status, ["confirmed", "reserve"]),
      ),
    )
    .for("update");
  if (!held) return null;
  await tx
    .update(attendance)
    .set({ status: "unavailable", waitlistedAt: null, updatedAt: new Date() })
    .where(eq(attendance.id, held.id));
  return held;
}

/** Record replies while holding the event lock, deduplicating repeated replies. */
export async function recordAttendanceResponse(
  tx: CapacityExecutor,
  input: ResponseInput,
) {
  const { eventId, attendanceId, playerId, actorId, source, status } = input;
  if (attendanceId && (source === "self" || source === "guest")) {
    const [previous] = await tx
      .select({
        id: attendanceResponses.id,
        actorId: attendanceResponses.actorId,
        source: attendanceResponses.source,
        status: attendanceResponses.status,
      })
      .from(attendanceResponses)
      .where(eq(attendanceResponses.attendanceId, attendanceId))
      .orderBy(desc(attendanceResponses.id))
      .limit(1);
    if (
      previous?.actorId === actorId &&
      previous.source === source &&
      previous.status === status
    )
      return { id: previous.id, recorded: false };
  }
  const [record] = await tx
    .insert(attendanceResponses)
    .values({
      matchSessionId: eventId,
      attendanceId,
      playerId,
      actorId,
      source,
      status,
    })
    .returning({ id: attendanceResponses.id });

  if (source !== "staff" && source !== "waitlist") {
    await notifyEventResponse(tx, input);
  }
  return { id: record.id, recorded: true };
}

async function notifyEventResponse(
  tx: CapacityExecutor,
  { eventId, attendanceId, status, actorId }: ResponseInput,
) {
  const state =
    status === "confirmed"
      ? "yes"
      : status === "reserve"
        ? "waiting"
        : status === "unavailable" || status === "cancelled"
          ? "no"
          : null;
  if (!state) return;

  const recipients = await tx
    .selectDistinct({
      id: user.id,
      locale: user.locale,
      enabled: user.notificationsEnabled,
      title: matchSessions.title,
      teamId: teams.id,
      shareToken: matchSessions.shareToken,
      playerName: sql<string | null>`coalesce(
        (select coalesce(a.guest_name, p.name) from ${attendance} a
          left join ${user} p on p.id = a.player_id where a.id = ${attendanceId}),
        (select p.name from ${user} p where p.id = ${actorId})
      )`,
    })
    .from(matchSessions)
    .innerJoin(teams, eq(teams.id, matchSessions.teamId))
    .leftJoin(teamStaff, eq(teamStaff.teamId, teams.id))
    .innerJoin(
      user,
      or(
        eq(user.id, teams.ownerId),
        sql`${user.id} = ${teamStaff.userId} and ${teamStaff.permissions}
          && array['attendance.manage','communication.manage']::text[]`,
      ),
    )
    .where(eq(matchSessions.id, eventId));

  const notices = await Promise.all(
    recipients
      .filter(row => row.enabled && row.id !== actorId)
      .map(async row => {
        const t = await callupMessages(row.locale);
        return {
          userId: row.id,
          type:
            state === "yes"
              ? "attendance_confirmed"
              : state === "no"
                ? "attendance_refused"
                : "attendance_reserve",
          title: t("responseNoticeTitle", { title: row.title }),
          message: t(`response.${state}`, {
            name: row.playerName || t("participant"),
          }),
          metadata: {
            eventId,
            eventSlug: row.shareToken,
            teamId: row.teamId,
            audience: "staff",
            params: { title: row.title, name: row.playerName },
          },
        };
      }),
  );
  if (notices.length) await tx.insert(notifications).values(notices);
}
