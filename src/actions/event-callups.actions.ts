"use server";

import { and, asc, eq, inArray, isNull, notExists, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import {
  insertCallupAttendance,
  missingRosterInvitations,
  rosterInviteTargets,
} from "@/db/queries/callup-roster";
import { queueCallupDeliveries } from "@/db/queries/event-callup-deliveries";
import { currentEventAttendance } from "@/db/queries/event-invitations";
import { lockTeamForWrite } from "@/db/queries/team-authz";
import {
  attendance,
  eventCallupDeliveries,
  matchSessions,
  user,
} from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import { scheduleCallupEmails } from "@/lib/callup-email-delivery";
import type { CapacityExecutor } from "@/lib/event-capacity";
import { hasEventEnded } from "@/lib/event-time";
import { accessCan, getTeamAccess, isTeamArchived } from "@/lib/team-authz";

const eventInput = z.object({ eventId: z.number().int().positive() });

async function loadEvent(tx: CapacityExecutor, eventId: number) {
  return tx.query.matchSessions.findFirst({
    where: eq(matchSessions.id, eventId),
  });
}

async function writableEvent(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  eventId: number,
) {
  const event = await loadEvent(tx, eventId);
  if (!event) return null;
  await lockTeamForWrite(tx, event.teamId);
  const [locked] = await tx
    .select()
    .from(matchSessions)
    .where(eq(matchSessions.id, eventId))
    .for("update");
  return locked;
}

async function openEvent(
  tx: CapacityExecutor,
  event: Awaited<ReturnType<typeof loadEvent>> | null,
): Promise<boolean> {
  return Boolean(
    event &&
      !hasEventEnded(event) &&
      !["cancelled", "canceled", "completed"].includes(event.status) &&
      !(await isTeamArchived(event.teamId, tx)),
  );
}

async function inviteCandidates(
  tx: CapacityExecutor,
  eventId: number,
  teamId: number,
) {
  return (
    await missingRosterInvitations(
      tx,
      eventId,
      await rosterInviteTargets(tx, teamId),
    )
  )
    .map(({ id, name }) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

export const reviewAdditionalCallup = withAuthAction(
  eventInput,
  async (actor, { eventId }) => {
    const event = await loadEvent(db, eventId);
    if (!event || !(await openEvent(db, event))) {
      return { success: false, error: { code: "EVENT_CLOSED" } };
    }
    const access = await getTeamAccess(actor.id, event.teamId);
    if (!accessCan(access, "events.manage"))
      return { success: false, error: { code: "FORBIDDEN" } };

    return {
      success: true,
      data: await inviteCandidates(db, eventId, event.teamId),
    };
  },
);

export const addCallupPlayers = withAuthAction(
  eventInput.extend({
    playerIds: z.array(z.string().min(1).max(200)).min(1).max(500),
  }),
  async (actor, { eventId, playerIds }) => {
    const result = await db.transaction(async tx => {
      const event = await writableEvent(tx, eventId);
      if (!event || !(await openEvent(tx, event)))
        return { success: false as const, error: { code: "EVENT_CLOSED" } };
      const access = await getTeamAccess(actor.id, event.teamId, tx);
      if (!accessCan(access, "events.manage"))
        return { success: false as const, error: { code: "FORBIDDEN" } };

      const ids = [...new Set(playerIds)];
      const roster = await rosterInviteTargets(tx, event.teamId, ids);
      if (roster.length !== ids.length)
        return { success: false as const, error: { code: "ROSTER_CHANGED" } };
      const targets = await missingRosterInvitations(tx, event.id, roster);
      const inserted = await insertCallupAttendance(tx, event.id, targets);
      const count = await queueCallupDeliveries(tx, event, {
        attendanceIds: inserted.map(row => row.id),
        requestedBy: actor.id,
        kind: "invitation",
      });
      return {
        success: true as const,
        data: { count, shareToken: event.shareToken },
      };
    });
    if (result.success) {
      revalidatePath(`/arena/events/${eventId}`);
      revalidatePath(`/event/${result.data.shareToken}`);
      scheduleCallupEmails([eventId]);
    }
    return result;
  },
);

async function pendingRecipients(tx: CapacityExecutor, eventId: number) {
  const rows = await tx
    .select({ id: attendance.id, name: user.name, guest: attendance.guestName })
    .from(attendance)
    .leftJoin(user, eq(user.id, attendance.playerId))
    .where(
      and(
        currentEventAttendance(eventId),
        inArray(attendance.status, ["pending", "invited"]),
        or(eq(user.notificationsEnabled, true), isNull(user.id)),
        notExists(
          tx
            .select({ id: eventCallupDeliveries.id })
            .from(eventCallupDeliveries)
            .where(
              and(
                eq(eventCallupDeliveries.attendanceId, attendance.id),
                eq(eventCallupDeliveries.kind, "reminder"),
              ),
            ),
        ),
      ),
    )
    .orderBy(asc(attendance.id));
  return rows.map(({ id, name, guest }) => ({ id, name: guest || name }));
}

export const reviewCallupReminder = withAuthAction(
  eventInput,
  async (actor, { eventId }) => {
    const event = await loadEvent(db, eventId);
    if (!event || !(await openEvent(db, event)))
      return { success: false, error: { code: "EVENT_CLOSED" } };
    const access = await getTeamAccess(actor.id, event.teamId);
    if (
      !accessCan(access, "attendance.manage") &&
      !accessCan(access, "communication.manage")
    )
      return { success: false, error: { code: "FORBIDDEN" } };
    return {
      success: true,
      data: {
        recipients: await pendingRecipients(db, eventId),
        title: event.title,
      },
    };
  },
);

export const sendCallupReminder = withAuthAction(
  eventInput.extend({
    reviewedIds: z.array(z.number().int().positive()).min(1).max(500),
    reviewedTitle: z.string().min(1),
  }),
  async (actor, { eventId, reviewedIds, reviewedTitle }) => {
    const result = await db.transaction(async tx => {
      const event = await writableEvent(tx, eventId);
      if (!event || !(await openEvent(tx, event)))
        return { success: false as const, error: { code: "EVENT_CLOSED" } };
      const access = await getTeamAccess(actor.id, event.teamId, tx);
      if (
        !accessCan(access, "attendance.manage") &&
        !accessCan(access, "communication.manage")
      )
        return { success: false as const, error: { code: "FORBIDDEN" } };

      const latest = (await pendingRecipients(tx, eventId)).map(row => row.id);
      if (
        event.title !== reviewedTitle ||
        latest.length !== reviewedIds.length ||
        latest.some((id, i) => id !== reviewedIds[i])
      )
        return { success: false as const, error: { code: "REVIEW_CHANGED" } };

      const count = await queueCallupDeliveries(tx, event, {
        attendanceIds: latest,
        requestedBy: actor.id,
        kind: "reminder",
      });
      return { success: true as const, data: { count } };
    });
    if (result.success) scheduleCallupEmails([eventId]);
    return result;
  },
);
