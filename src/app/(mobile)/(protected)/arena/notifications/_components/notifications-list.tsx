"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  markAllAsRead,
  markNotificationAsRead,
} from "@/actions/notifications.actions";
import {
  SCREEN_HEADER_ACTION,
  ScreenHeader,
} from "@/components/arena/screen-header";
import { notificationText } from "@/lib/notification-text";
import { cn, formatRelativeTime } from "@/lib/utils";
import {
  matchesFilter,
  NOTIFICATION_FILTER_KEYS,
  type NotificationFilterKey,
  resolveNotificationIcon,
} from "../_utils/notifications-helpers";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
  metadata?: unknown;
}

interface NotificationsListProps {
  initialNotifications: Notification[];
  loadError?: boolean;
}

function renderFormattedText(text: string, isRead: boolean) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      const clean = part.slice(2, -2);
      return (
        <span
          key={`${index}-${clean}`}
          className={cn(
            "font-extrabold",
            isRead ? "text-arena-text-sec" : "text-arena-text",
          )}
        >
          {clean}
        </span>
      );
    }
    return (
      <span
        key={`${index}-${part}`}
        className={isRead ? "text-arena-text-muted" : "text-arena-text-sec"}
      >
        {part}
      </span>
    );
  });
}

function sortByNewest(items: Notification[]): Notification[] {
  return [...items].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function NotificationsList({
  initialNotifications,
  loadError = false,
}: NotificationsListProps) {
  const t = useTranslations("notificationsPage");
  const locale = useLocale();
  const common = useTranslations("common");
  const router = useRouter();
  const locked = useRef(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<NotificationFilterKey>("all");
  const [notifications, setNotifications] = useState<Notification[]>(() =>
    sortByNewest(initialNotifications),
  );

  useEffect(() => {
    setNotifications(sortByNewest(initialNotifications));
  }, [initialNotifications]);

  const markRead = (id?: string) => {
    if (locked.current) return;
    locked.current = true;
    setFailed(false);
    const targets = new Set(
      notifications.filter(n => !id || n.id === id).map(n => n.id),
    );
    startTransition(async () => {
      try {
        const result = id
          ? await markNotificationAsRead(id)
          : await markAllAsRead();
        if (!result.success) {
          setFailed(true);
          return;
        }
        setNotifications(prev =>
          prev.map(n => (targets.has(n.id) ? { ...n, read: true } : n)),
        );
        void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      } catch {
        setFailed(true);
      } finally {
        locked.current = false;
      }
    });
  };

  const unreadCount = notifications.filter(n => !n.read).length;
  const counts = Object.fromEntries(
    NOTIFICATION_FILTER_KEYS.map(key => [
      key,
      notifications.filter(n => matchesFilter(n.type, n.read, key)).length,
    ]),
  ) as Record<NotificationFilterKey, number>;
  const filtered = notifications.filter(n =>
    matchesFilter(n.type, n.read, filter),
  );

  return (
    <div className="jb-page flex h-full flex-col">
      <div className="jb-page-inner flex flex-1 flex-col gap-5 pb-20">
        <ScreenHeader
          title={t("header.title")}
          description={
            unreadCount > 0 &&
            !loadError && (
              <output>{t("unreadCount", { count: unreadCount })}</output>
            )
          }
          actions={
            unreadCount > 0 &&
            !loadError && (
              <button
                disabled={pending}
                onClick={() => markRead()}
                type="button"
                className={SCREEN_HEADER_ACTION}
              >
                {t("actions.markAllRead")}
              </button>
            )
          }
        />

        <section className="jb-esports-panel flex flex-1 flex-col lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
          {loadError ? (
            <div className="space-y-3 p-6 text-center">
              <p role="alert" className="text-arena-body text-arena-danger">
                {common("loadError")}
              </p>
              <button
                type="button"
                className="press min-h-11 rounded-arena-control bg-arena-primary px-4 font-bold text-arena-on-primary"
                disabled={pending}
                onClick={() => startTransition(() => router.refresh())}
              >
                {common("retry")}
              </button>
            </div>
          ) : (
            <>
              {failed && (
                <p
                  role="alert"
                  className="p-4 text-arena-body font-semibold text-arena-danger lg:col-span-2"
                >
                  {t("readError")}
                </p>
              )}
              <div className="grid grid-cols-2 gap-1 border-b border-dashed border-arena-border/80 p-2 sm:grid-cols-4 lg:row-start-2 lg:flex lg:flex-col lg:self-start lg:border-r lg:border-b-0">
                {NOTIFICATION_FILTER_KEYS.map(key => {
                  const active = filter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFilter(key)}
                      className={cn(
                        "press flex min-h-11 items-center justify-center gap-1.5 rounded-arena-control px-1 py-2 text-arena-body font-semibold wrap-anywhere lg:justify-between lg:px-3",
                        active
                          ? "bg-arena-primary font-extrabold text-arena-on-primary"
                          : "text-arena-text-muted hover:text-arena-text-sec",
                      )}
                    >
                      <span>{t(`filters.${key}`)}</span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid min-w-5 place-items-center rounded-full px-1.5 text-arena-label font-bold tabular-nums",
                          active
                            ? "bg-arena-on-primary/20"
                            : "bg-arena-surface-el text-arena-text-sec",
                        )}
                      >
                        {counts[key]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex-1 p-3 sm:p-5 lg:col-start-2 lg:row-start-2">
                {filtered.length === 0 ? (
                  <EmptyState
                    clear={() => setFilter("all")}
                    t={t}
                    hasFilter={filter !== "all"}
                  />
                ) : (
                  <ul key={filter} className="motion-lineup space-y-2.5">
                    {filtered.map(notification => (
                      <NotificationRow
                        key={notification.id}
                        notification={notification}
                        locale={locale}
                        pending={pending}
                        onMarkAsRead={markRead}
                      />
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function notificationLink({ type, metadata }: Notification) {
  const data = metadata as {
    eventSlug?: unknown;
    audience?: unknown;
    paymentId?: unknown;
  } | null;
  if (
    type === "payment_validation_required" &&
    Number.isSafeInteger(data?.paymentId)
  )
    return { href: `/arena/payments/PAY-${data?.paymentId}`, review: true };
  if (
    typeof data?.eventSlug !== "string" ||
    !/^[\da-f-]{36}$/i.test(data.eventSlug)
  )
    return null;
  const base = data.audience === "staff" ? "/arena/events" : "/event";
  return { href: `${base}/${data.eventSlug}`, review: false };
}

function NotificationRow({
  notification,
  locale,
  onMarkAsRead,
  pending,
}: {
  pending: boolean;
  notification: Notification;
  locale: string;
  onMarkAsRead: (id: string) => void;
}) {
  const { Icon, cls } = resolveNotificationIcon(notification.type);
  const t = useTranslations("notificationsPage");
  const callup = useTranslations("callupWorkflow");
  const charges = useTranslations("charges");
  const text = notificationText(notification, useTranslations(), locale);
  const timeAgo = formatRelativeTime(notification.createdAt, locale);
  const link = notificationLink(notification);

  return (
    <li>
      <button
        type="button"
        disabled={pending || notification.read}
        onClick={() => onMarkAsRead(notification.id)}
        className={cn(
          "press flex w-full text-left wrap-anywhere items-start gap-3.5 rounded-arena-card border p-4 transition-all duration-200 focus-visible:outline-none focus-visible:ring-inset focus-visible:ring-2 focus-visible:ring-arena-primary select-none",
          notification.read
            ? "cursor-default border-arena-border/60 bg-arena-surface/40"
            : "jb-tier-card jb-tier-primary cursor-pointer",
        )}
      >
        <span
          className={cn(
            "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-arena-control",
            cls,
          )}
        >
          <Icon size={18} strokeWidth={2.2} />
        </span>

        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block text-arena-body leading-snug",
              notification.read ? "text-arena-text-muted" : "text-arena-text",
            )}
          >
            {renderFormattedText(text.title, notification.read)}
            {text.message.trim() &&
              text.message.trim() !== text.title.trim() && (
                <span className="mt-1 block text-arena-body leading-relaxed">
                  {renderFormattedText(text.message, notification.read)}
                </span>
              )}
          </span>
          <span
            // Seconds may pass between the server render and hydration.
            suppressHydrationWarning
            className="mt-1.5 block text-arena-meta font-medium text-arena-text-muted"
          >
            {timeAgo}
          </span>
        </span>

        <span
          aria-hidden="true"
          data-read={notification.read}
          className="unread-dot mt-2 ml-2 block size-2 shrink-0 rounded-full bg-arena-primary"
        />
        {!notification.read && (
          <span className="sr-only">{t("actions.markRead")}</span>
        )}
      </button>
      {link && (
        <Link
          href={link.href}
          className="press inline-flex min-h-11 items-center px-4 text-arena-body font-bold text-arena-primary"
        >
          {link.review ? charges("reviewTitle") : callup("openEvent")}
        </Link>
      )}
    </li>
  );
}

function EmptyState({
  t,
  hasFilter,
  clear,
}: {
  clear: () => void;
  t: ReturnType<typeof useTranslations<"notificationsPage">>;
  hasFilter: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-arena-card border border-arena-border bg-arena-surface text-arena-text-muted">
        <Bell size={24} strokeWidth={1.5} />
      </div>
      <div>
        <p className="text-arena-section font-bold text-arena-text">
          {hasFilter ? t("emptyFilter.title") : t("empty.title")}
        </p>
        <p className="mt-1 text-arena-body text-arena-text-muted">
          {hasFilter ? t("emptyFilter.description") : t("empty.description")}
        </p>
      </div>
      {hasFilter && (
        <button
          className="press min-h-11 rounded-arena-control border border-arena-border px-4 text-arena-body font-bold text-arena-text"
          type="button"
          onClick={clear}
        >
          {t("filters.all")}
        </button>
      )}
    </div>
  );
}
