import { and, asc, eq, inArray, isNull, lte } from "drizzle-orm";
import { after } from "next/server";
import { createElement } from "react";
import { CallupEmail } from "@/components/emails/callup-email";
import { db } from "@/db/client";
import {
  attendance,
  eventCallupDeliveries,
  matchSessions,
  teams,
  user,
} from "@/db/schema";
import { callupMessages } from "@/lib/callup-messages";
import { sendTransactionalEmail } from "@/lib/email";
import { hasEventEnded } from "@/lib/event-time";
import { accessCan, getTeamAccess } from "@/lib/team-authz";
import { getBaseURL } from "@/lib/utils";

const LEASE_MS = 60_000;
const RETRY_WINDOW_MS = 23 * 60 * 60_000;
const DELIVERY_LIMIT = 40;
const MAX_ATTEMPTS = 3;

async function loadReadyDeliveries(now: Date, eventIds?: number[]) {
  return db
    .select({
      delivery: eventCallupDeliveries,
      status: attendance.status,
      guestEmail: attendance.guestEmail,
      accountEmail: user.email,
      notificationsEnabled: user.notificationsEnabled,
      locale: user.locale,
      event: matchSessions,
      archivedAt: teams.archivedAt,
    })
    .from(eventCallupDeliveries)
    .innerJoin(
      attendance,
      eq(attendance.id, eventCallupDeliveries.attendanceId),
    )
    .innerJoin(matchSessions, eq(matchSessions.id, attendance.matchSessionId))
    .innerJoin(teams, eq(teams.id, matchSessions.teamId))
    .leftJoin(user, eq(user.id, attendance.playerId))
    .where(
      and(
        isNull(eventCallupDeliveries.finishedAt),
        lte(eventCallupDeliveries.availableAt, now),
        eventIds ? inArray(matchSessions.id, eventIds) : undefined,
      ),
    )
    .orderBy(
      asc(eventCallupDeliveries.createdAt),
      asc(eventCallupDeliveries.id),
    )
    .limit(DELIVERY_LIMIT);
}

async function canSend(
  row: Awaited<ReturnType<typeof loadReadyDeliveries>>[number],
) {
  const { delivery, event } = row;
  const responseExpected = row.status === "pending" || row.status === "invited";
  if (
    row.archivedAt ||
    hasEventEnded(event) ||
    ["cancelled", "canceled", "completed"].includes(event.status) ||
    row.notificationsEnabled === false
  )
    return false;
  if (delivery.kind === "promotion") return row.status === "confirmed";
  if (!delivery.requestedBy || !responseExpected) return false;
  const access = await getTeamAccess(delivery.requestedBy, event.teamId);
  return delivery.kind === "invitation"
    ? accessCan(access, "events.manage")
    : accessCan(access, "attendance.manage") ||
        accessCan(access, "communication.manage");
}

export async function flushCallupEmails(eventIds?: number[]) {
  if (eventIds && !eventIds.length) return { sent: 0, failed: 0 };
  const rows = await loadReadyDeliveries(new Date(), eventIds);
  let sent = 0;
  let failed = 0;
  for (const row of rows) {
    const { delivery, event } = row;
    const now = new Date();
    const to = row.accountEmail || row.guestEmail;
    const exhausted =
      delivery.attempts >= MAX_ATTEMPTS ||
      (delivery.firstAttemptAt &&
        now.getTime() - delivery.firstAttemptAt.getTime() >= RETRY_WINDOW_MS);
    const eligible = Boolean(to && !exhausted && (await canSend(row)));
    const scope = and(
      eq(eventCallupDeliveries.id, delivery.id),
      isNull(eventCallupDeliveries.finishedAt),
      eq(eventCallupDeliveries.attempts, delivery.attempts),
      lte(eventCallupDeliveries.availableAt, now),
    );
    if (!eligible || !to) {
      await db
        .update(eventCallupDeliveries)
        .set({ finishedAt: now })
        .where(scope);
      continue;
    }

    const [lease] = await db
      .update(eventCallupDeliveries)
      .set({
        availableAt: new Date(now.getTime() + LEASE_MS),
        firstAttemptAt: delivery.firstAttemptAt ?? now,
        attempts: delivery.attempts + 1,
      })
      .where(scope)
      .returning({ id: eventCallupDeliveries.id });
    if (!lease) continue;

    const t = await callupMessages(row.locale);
    const eventUrl = new URL(`/event/${event.shareToken}`, getBaseURL()).href;
    const title = t(`${delivery.kind}Title`, { title: event.title });
    const message = t(`${delivery.kind}Body`, { title: event.title });
    const result = await sendTransactionalEmail({
      to,
      subject: title,
      react: createElement(CallupEmail, {
        title,
        message,
        eventUrl,
        eventLabel: t("openEvent"),
        responses:
          delivery.kind === "promotion"
            ? undefined
            : { going: t("going"), notGoing: t("notGoing") },
      }),
      idempotencyKey: `event-callup/${delivery.id}`,
    });
    if (!result.success) {
      failed++;
      continue;
    }
    sent++;
    await db
      .update(eventCallupDeliveries)
      .set({ finishedAt: new Date() })
      .where(
        and(
          eq(eventCallupDeliveries.id, delivery.id),
          isNull(eventCallupDeliveries.finishedAt),
        ),
      );
  }
  return { sent, failed };
}

/** Delivery is independent of the successful event write. The existing cron clears the queue. */
export function scheduleCallupEmails(eventIds: number[]) {
  try {
    after(async () => {
      try {
        const { failed } = await flushCallupEmails(eventIds);
        if (failed)
          console.warn("callup:emailDeliveryUnsuccessful", { count: failed });
      } catch {
        console.error("callup:emailDeliveryFailed");
      }
    });
  } catch {
    // Test/CLI writes have no request lifecycle; the existing cron owns queued sends.
  }
}
