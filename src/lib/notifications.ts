import { db } from "@/db/client";
import { notifications } from "@/db/schema";

/** Insert a notification for a user, respecting their preferences. */
export async function sendNotification(params: {
  userId: string;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
  dedupeKey?: string;
}) {
  const userResult = await db.query.user.findFirst({
    where: (u, { eq }) => eq(u.id, params.userId),
    columns: { notificationsEnabled: true },
  });

  if (userResult && !userResult.notificationsEnabled) {
    return { success: true as const, skipped: true };
  }

  const [created] = await db
    .insert(notifications)
    .values({
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      metadata: params.metadata,
      dedupeKey: params.dedupeKey,
    })
    .onConflictDoNothing({
      target: [notifications.userId, notifications.dedupeKey],
    })
    .returning({ id: notifications.id });

  return { success: true as const, skipped: !created };
}

/** Notify team manager that a payment was submitted and needs validation. */
export async function notifyPaymentValidationRequired(params: {
  managerId: string;
  athleteName: string;
  eventTitle: string;
  paymentId: number;
  eventId: number;
}) {
  return sendNotification({
    userId: params.managerId,
    type: "payment_validation_required",
    title: "Pagamento aguarda validação",
    message: `${params.athleteName} submeteu pagamento para "${params.eventTitle}".`,
    metadata: {
      paymentId: params.paymentId,
      eventId: params.eventId,
      params: { name: params.athleteName, title: params.eventTitle },
    },
  });
}
