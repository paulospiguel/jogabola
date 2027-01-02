import { and, eq, isNull, ne, or, sql } from "drizzle-orm";
import { PAYMENT_STATUS } from "@/constants/payments";
import { db } from "@/db/client";
import { attendance, matchReservations, payments } from "@/db/schema";
import { user } from "@/db/schema/users";
import { sendEventReminder } from "@/lib/email";
import { emailDate, emailMessages } from "@/lib/email-messages";
import { eventNotificationParams } from "@/lib/notification-text";
import { sendNotification } from "@/lib/notifications";

/**
 * Envia lembretes de evento (e-mail + notificação in-app) para todos os
 * jogadores confirmados num evento específico.
 *
 * Idempotente: verifica se já existe notificação do tipo
 * `event_reminder_24h` com `metadata.matchSessionId === eventId` antes
 * de enviar.
 *
 * Não é Server Action — é chamado a partir de Route Handlers de cron.
 */
export async function sendEventReminderCron(
  eventId: number,
): Promise<{ sent: number; skipped: number; failed: number }> {
  // Fetch event details
  const event = await db.query.matchSessions.findFirst({
    where: (ms, { eq }) => eq(ms.id, eventId),
    columns: {
      id: true,
      title: true,
      startsAt: true,
      location: true,
      capacity: true,
      teamId: true,
      shareToken: true,
      rosterOnly: true,
    },
  });

  if (!event || !event.startsAt) {
    console.warn(`[cron:event-reminders] event ${eventId} not found`);
    return { sent: 0, skipped: 0, failed: 0 };
  }

  // Fetch confirmed attendance with player info
  const confirmedAttendees = await db
    .select({
      playerId: attendance.playerId,
      playerName: user.name,
      playerEmail: user.email,
      locale: user.locale,
      notificationsEnabled: user.notificationsEnabled,
      guestEmail: attendance.guestEmail,
    })
    .from(attendance)
    .innerJoin(user, eq(attendance.playerId, user.id))
    .where(
      and(
        eq(attendance.matchSessionId, eventId),
        eq(attendance.status, "confirmed"),
        isNull(user.anonymizedAt),
      ),
    );

  // Count total confirmed for the event (for the email stats)
  const confirmedCount = confirmedAttendees.length;

  const now = new Date();
  const hoursUntil = Math.round(
    (event.startsAt.getTime() - now.getTime()) / 3_600_000,
  );

  let sent = 0;
  let skipped = 0;
  let failed = 0;

  async function remind(attendee: (typeof confirmedAttendees)[number]) {
    if (!event) return;
    const { playerId, playerEmail } = attendee;
    if (!playerId || !playerEmail || attendee.notificationsEnabled === false) {
      skipped++;
      return;
    }

    // Idempotency: look for a reminder of this exact event, since the player
    // may already have reminders of other events.
    const existingReminder = await db.query.notifications.findFirst({
      where: (n, { and, eq }) =>
        and(
          eq(n.userId, playerId),
          eq(n.type, "event_reminder_24h"),
          sql`${n.metadata}->>'matchSessionId' = ${String(eventId)}`,
        ),
      columns: { id: true },
    });

    if (existingReminder) {
      skipped++;
      return;
    }

    // Send email in the language saved by this player
    const { locale } = emailMessages(attendee.locale);
    const email = await sendEventReminder(
      playerEmail,
      attendee.playerName,
      {
        eventRef: event.shareToken,
        isGuest: Boolean(attendee.guestEmail),
        rosterOnly: event.rosterOnly,
        title: event.title,
        date: emailDate(event.startsAt, locale, {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
        time: emailDate(event.startsAt, locale, {
          hour: "2-digit",
          minute: "2-digit",
        }),
        location: event.location,
        hoursUntil,
        confirmedCount,
        totalSpots: event.capacity ?? 0,
      },
      locale,
      `event-reminder/${event.id}/${playerId}`,
    );

    // The in-app reminder is created even when the email fails.
    await sendNotification({
      userId: playerId,
      type: "event_reminder_24h",
      title: `Jogo amanhã — ${event.title}`,
      message: `O teu jogo começa em ${hoursUntil}h. Local: ${event.location}.`,
      metadata: {
        matchSessionId: event.id,
        startsAt: event.startsAt.toISOString(),
        params: eventNotificationParams(event),
      },
    });

    if (email.success) sent++;
    else failed++;
  }

  for (const attendee of confirmedAttendees) {
    // One broken reminder must not hold back the people after it.
    await remind(attendee).catch(() => {
      failed++;
    });
  }

  return { sent, skipped, failed };
}

/**
 * Envia lembretes de pagamento em atraso (notificação in-app) para
 * jogadores confirmados que ainda não pagaram.
 *
 * Existing reminders are found by exact event, including the legacy rows
 * without a deduplication key. The unique key guards concurrent new writes.
 *
 * Não é Server Action — é chamado a partir de Route Handlers de cron.
 */
export async function sendPaymentRemindersCron(): Promise<{
  sent: number;
  skipped: number;
}> {
  const now = new Date();
  const upcomingEvents = await db.query.matchSessions.findMany({
    where: (event, { and, eq, gt, notInArray }) =>
      and(
        eq(event.paymentRequired, true),
        gt(event.startsAt, now),
        notInArray(event.status, ["cancelled", "canceled", "completed"]),
      ),
    columns: {
      id: true,
      title: true,
      startsAt: true,
      paymentDeadlineHours: true,
    },
  });

  let sent = 0;
  let skipped = 0;

  for (const event of upcomingEvents) {
    if (!event.paymentDeadlineHours) continue;
    const deadlineAt = new Date(
      event.startsAt.getTime() - event.paymentDeadlineHours * 3_600_000,
    );
    if (deadlineAt > now) continue;

    const confirmedAttendees = await db
      .select({ playerId: attendance.playerId })
      .from(attendance)
      .leftJoin(
        matchReservations,
        and(
          eq(matchReservations.matchSessionId, attendance.matchSessionId),
          eq(matchReservations.playerId, attendance.playerId),
        ),
      )
      .leftJoin(payments, eq(payments.matchReservationId, matchReservations.id))
      .where(
        and(
          eq(attendance.matchSessionId, event.id),
          eq(attendance.status, "confirmed"),
          or(
            isNull(matchReservations.id),
            and(
              ne(matchReservations.status, "cancelled"),
              ne(matchReservations.status, "confirmed"),
              ne(matchReservations.status, "approved"),
            ),
          ),
          or(
            isNull(payments.id),
            eq(payments.status, PAYMENT_STATUS.PENDING),
            eq(payments.status, PAYMENT_STATUS.REJECTED),
            eq(payments.status, PAYMENT_STATUS.FAILED),
          ),
        ),
      );

    for (const { playerId } of confirmedAttendees) {
      if (!playerId) continue;

      const reminder = await db.query.notifications.findFirst({
        where: (n, { and, eq }) =>
          and(
            eq(n.userId, playerId),
            eq(n.type, "payment_deadline_reminder"),
            sql`${n.metadata}->>'eventId' = ${String(event.id)}`,
          ),
        columns: { id: true },
      });
      if (reminder) {
        skipped++;
        continue;
      }

      const notification = await sendNotification({
        userId: playerId,
        type: "payment_deadline_reminder",
        dedupeKey: `payment_deadline_reminder:${event.id}`,
        title: `Prazo de pagamento ultrapassado — ${event.title}`,
        message: `O prazo de pagamento para "${event.title}" já passou. Regulariza o pagamento para garantires o teu lugar.`,
        metadata: {
          eventId: event.id,
          deadlineAt: deadlineAt.toISOString(),
          params: { title: event.title },
        },
      });

      if (notification.skipped) {
        skipped++;
      } else {
        sent++;
      }
    }
  }

  return { sent, skipped };
}
