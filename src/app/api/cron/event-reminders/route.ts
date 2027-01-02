import * as Sentry from "@sentry/nextjs";
import { and, between, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { redactExpiredMembershipInvitations } from "@/db/queries/team-membership-invitations";
import { matchSessions } from "@/db/schema";
import { flushCallupEmails } from "@/lib/callup-email-delivery";
import { isAuthorizedCron } from "@/lib/cron-auth";
import { sendEventReminderCron } from "@/lib/cron-reminders";
import { pingHeartbeat } from "@/lib/heartbeat";

/**
 * Cron: dispara lembretes de jogo ~24h antes do evento.
 * Schedule: 0 9 * * * (1×/dia — limite do plano Hobby na Vercel)
 * Janela [now+24h, now+48h]: com execução diária às 09:00 UTC cobre
 * eventos do dia seguinte (idempotente via notificação event_reminder_24h).
 */
async function run(req: Request) {
  if (!isAuthorizedCron(req)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 3_600_000);
  const in48h = new Date(now.getTime() + 48 * 3_600_000);
  // The queue and the reminders are independent: a failure is reported, and
  // the other one still runs.
  const [callups, events] = await Promise.all([
    flushCallupEmails().catch(error => {
      Sentry.captureException(error, { tags: { cron: "callup-emails" } });
      return { sent: 0, failed: 1 };
    }),
    db.query.matchSessions.findMany({
      columns: { id: true },
      where: and(
        between(matchSessions.startsAt, in24h, in48h),
        eq(matchSessions.status, "scheduled"),
      ),
    }),
    redactExpiredMembershipInvitations(now).catch(() => {
      console.warn("[cron:event-reminders] invite cleanup failed");
    }),
  ]);

  let totalSent = 0;
  let totalSkipped = 0;
  let totalFailed = 0;

  for (const ev of events) {
    try {
      const { sent, skipped, failed } = await sendEventReminderCron(ev.id);
      totalSent += sent;
      totalSkipped += skipped;
      totalFailed += failed;
    } catch (error) {
      totalFailed++;
      Sentry.captureException(error, { tags: { cron: "event-reminders" } });
    }
  }

  console.info("[cron:event-reminders] done", {
    events: events.length,
    sent: totalSent,
    skipped: totalSkipped,
    failed: totalFailed,
    callups,
  });

  // A few rejected addresses are expected; nothing delivered is an outage.
  const sentAny = totalSent + callups.sent > 0;
  return Response.json({
    ok: sentAny || totalFailed + callups.failed === 0,
    events: events.length,
    sent: totalSent,
    skipped: totalSkipped,
    failed: totalFailed,
    callups,
  });
}

export async function GET(req: Request) {
  if (!isAuthorizedCron(req)) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const response = await run(req);
    const { ok } = await response.clone().json();
    await pingHeartbeat("event-reminders", ok === true);
    return response;
  } catch (error) {
    Sentry.captureException(error, { tags: { cron: "event-reminders" } });
    await pingHeartbeat("event-reminders", false);
    throw error;
  }
}
