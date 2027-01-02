import { and, asc, eq, inArray, isNull, lte } from "drizzle-orm";
import { after } from "next/server";
import { createElement } from "react";
import { CallupEmail } from "@/components/emails/callup-email";
import { db } from "@/db/client";
import { EXPECTED_STATUSES } from "@/db/queries/event-callup-deliveries";
import {
  attendance,
  eventCallupDeliveries,
  matchSessions,
  teams,
  user,
} from "@/db/schema";
import { callupText } from "@/lib/callup-messages";
import { sendTransactionalEmail } from "@/lib/email";
import { hasEventEnded } from "@/lib/event-time";
import { accessCan, getTeamAccess } from "@/lib/team-authz";
import { getBaseURL } from "@/lib/utils";

const LEASE_MS = 60_000;
const RETRY_WINDOW_MS = 23 * 60 * 60_000;
const DELIVERY_LIMIT = 40;
const MAX_ATTEMPTS = 3;
/** Stays under LEASE_MS, so a batch never meets its own expired leases. */
const FLUSH_BUDGET_MS = 45_000;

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
    event.status === "completed" ||
    row.notificationsEnabled === false
  )
    return false;
  const cancelled = ["cancelled", "canceled"].includes(event.status);
  if (cancelled !== (delivery.kind === "cancelled")) return false;
  if (delivery.kind === "changed" || delivery.kind === "cancelled")
    return EXPECTED_STATUSES.some(status => status === row.status);
  if (delivery.kind === "promotion") return row.status === "confirmed";
  if (!delivery.requestedBy || !responseExpected) return false;
  const access = await getTeamAccess(delivery.requestedBy, event.teamId);
  return delivery.kind === "invitation"
    ? accessCan(access, "events.manage")
    : accessCan(access, "attendance.manage") ||
        accessCan(access, "communication.manage");
}

async function deliver(
  row: Awaited<ReturnType<typeof loadReadyDeliveries>>[number],
): Promise<"sent" | "failed" | "skipped"> {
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
    return "skipped";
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
  if (!lease) return "skipped";

  const { t, title, message, when } = await callupText(
    row.locale,
    delivery.kind,
    event,
  );
  const eventUrl = new URL(`/event/${event.shareToken}`, getBaseURL()).href;
  const awaitingReply = row.status === "pending" || row.status === "invited";
  const result = await sendTransactionalEmail({
    to,
    subject: title,
    react: createElement(CallupEmail, {
      locale: row.locale,
      title,
      message,
      when,
      place: event.location,
      eventUrl,
      eventLabel: t("openEvent"),
      responses:
        awaitingReply && delivery.kind !== "cancelled"
          ? { going: t("going"), notGoing: t("notGoing") }
          : undefined,
    }),
    idempotencyKey: `event-callup/${delivery.id}`,
  });
  if (!result.success) return "failed";
  await db
    .update(eventCallupDeliveries)
    .set({ finishedAt: new Date() })
    .where(
      and(
        eq(eventCallupDeliveries.id, delivery.id),
        isNull(eventCallupDeliveries.finishedAt),
      ),
    );
  return "sent";
}

/** Sends one at a time: the provider limits requests per second. */
export async function flushCallupEmails(eventIds?: number[]) {
  const total = { sent: 0, failed: 0 };
  if (eventIds && !eventIds.length) return total;
  const deadline = Date.now() + FLUSH_BUDGET_MS;
  // What does not fit in the budget stays queued for the next run.
  while (Date.now() < deadline) {
    const rows = await loadReadyDeliveries(new Date(), eventIds);
    let failures = 0;
    for (const row of rows) {
      if (Date.now() >= deadline) break;
      // One broken delivery must not hold back the people after it.
      // The email provider limits requests per second.
      // react-doctor-disable-next-line react-doctor/async-await-in-loop
      const outcome = await deliver(row).catch(() => "failed" as const);
      if (outcome === "sent") total.sent++;
      if (outcome === "failed") failures++;
    }
    total.failed += failures;
    // A row that failed before its lease is still ready and would repeat here.
    if (rows.length < DELIVERY_LIMIT || failures) break;
  }
  return total;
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

type DeletedEventRecipient = { email: string | null; locale: string | null };

/** The queue rows disappear with the event, so this notice is sent directly. */
export function scheduleDeletionEmails(
  event: { title: string; startsAt: Date; location: string },
  recipients: DeletedEventRecipient[],
) {
  after(async () => {
    let failed = 0;
    for (const { email, locale } of recipients) {
      if (!email) continue;
      try {
        // The email provider limits requests per second.
        // react-doctor-disable-next-line react-doctor/async-await-in-loop
        const { title, message, when } = await callupText(
          locale,
          "cancelled",
          event,
        );
        const result = await sendTransactionalEmail({
          to: email,
          subject: title,
          react: createElement(CallupEmail, {
            locale,
            title,
            message,
            when,
            place: event.location,
          }),
        });
        if (!result.success) failed++;
      } catch {
        failed++;
      }
    }
    if (failed) console.warn("callup:deletionEmailFailed", { count: failed });
  });
}
