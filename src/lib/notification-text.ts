import { formatArenaDate } from "@/lib/arena-date";

/**
 * Values for the localized text of a notification, stored under
 * `metadata.params`. They repeat what the stored message already says.
 */
export type NotificationParams = {
  title: string;
  name?: string | null;
  startsAt?: string;
  place?: string;
};

type StoredNotification = {
  type: string;
  title: string;
  message: string;
  metadata?: unknown;
};

type Translate = (key: string, values?: Record<string, string>) => string;

const RESPONSES: Record<string, string> = {
  attendance_confirmed: "yes",
  attendance_refused: "no",
  attendance_reserve: "waiting",
};

/** Message key prefixes for notices that name an event, its date and place. */
const EVENT_NOTICES: Record<string, string> = {
  callup_invitation: "callupWorkflow.invitation",
  callup_reminder: "callupWorkflow.reminder",
  callup_changed: "callupWorkflow.changed",
  callup_cancelled: "callupWorkflow.cancelled",
  event_cancelled: "callupWorkflow.cancelled",
  attendance_reserve_promoted: "callupWorkflow.promotion",
  event_reminder_24h: "notificationsPage.text.eventReminder",
};

export function eventNotificationParams(event: {
  title: string;
  startsAt: Date;
  location: string;
}): NotificationParams {
  return {
    title: event.title,
    startsAt: event.startsAt.toISOString(),
    place: event.location,
  };
}

function readParams(
  metadata: unknown,
): Partial<Record<keyof NotificationParams, string>> {
  if (typeof metadata !== "object" || metadata === null) return {};
  const params: unknown = Reflect.get(metadata, "params");
  if (typeof params !== "object" || params === null) return {};
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => typeof value === "string"),
  );
}

/**
 * Title and message in the reader's language. Rows stored before the params
 * existed, and types unknown here, keep the text they were stored with.
 */
export function notificationText(
  notification: StoredNotification,
  t: Translate,
  locale: string,
): { title: string; message: string } {
  const { type } = notification;
  const { title, name, startsAt, place } = readParams(notification.metadata);
  const stored = { title: notification.title, message: notification.message };
  if (!title) return stored;

  if (Object.hasOwn(RESPONSES, type))
    return {
      title: t("callupWorkflow.responseNoticeTitle", { title }),
      message: t(`callupWorkflow.response.${RESPONSES[type]}`, {
        name: name || t("callupWorkflow.participant"),
      }),
    };

  if (Object.hasOwn(EVENT_NOTICES, type)) {
    if (!startsAt || !place || Number.isNaN(Date.parse(startsAt)))
      return stored;
    const prefix = EVENT_NOTICES[type];
    const details = t("callupWorkflow.eventDetails", {
      when: formatArenaDate(startsAt, locale, {
        style: "long",
        timeZone: "Europe/Lisbon",
      }),
      place,
    });
    return {
      title: t(`${prefix}Title`, { title }),
      message: `${t(`${prefix}Body`, { title })} ${details}`,
    };
  }

  if (type === "payment_deadline_reminder")
    return {
      title: t("notificationsPage.text.paymentDeadlineTitle", { title }),
      message: t("notificationsPage.text.paymentDeadlineBody", { title }),
    };

  if (type === "fine_waived")
    return {
      title: t("notificationsPage.text.fineWaivedTitle"),
      message: t("notificationsPage.text.fineWaivedBody", { title }),
    };

  if (type === "payment_validation_required")
    return {
      title: t("notificationsPage.text.paymentReviewTitle"),
      message: t("notificationsPage.text.paymentReviewBody", {
        title,
        name: name || t("callupWorkflow.participant"),
      }),
    };

  return stored;
}
