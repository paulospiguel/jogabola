"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import {
  markAllAsRead,
  markNotificationAsRead,
} from "@/actions/notifications.actions";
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
}

interface NotificationsListProps {
  initialNotifications: Notification[];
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
        className={isRead ? "text-arena-text-muted/80" : "text-arena-text-sec"}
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
}: NotificationsListProps) {
  const t = useTranslations("notificationsPage");
  const locale = useLocale();
  const [, startTransition] = useTransition();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<NotificationFilterKey>("all");
  const [notifications, setNotifications] = useState<Notification[]>(() =>
    sortByNewest(initialNotifications),
  );

  useEffect(() => {
    setNotifications(sortByNewest(initialNotifications));
  }, [initialNotifications]);

  const handleMarkAsRead = (id: string) => {
    // Optimistic, like "mark all": the row changes without waiting.
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n)),
    );
    const rollBack = () =>
      // Roll the optimistic change back so the row matches the server.
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, read: false } : n)),
      );
    void markNotificationAsRead(id)
      .then(res => {
        if (!res.success) rollBack();
      })
      .catch(rollBack)
      .then(() =>
        queryClient.invalidateQueries({ queryKey: ["notifications"] }),
      );
  };

  const handleMarkAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    startTransition(async () => {
      await markAllAsRead();
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    });
  };

  const unreadCount = notifications.filter(n => !n.read).length;
  const filtered = notifications.filter(n =>
    matchesFilter(n.type, n.read, filter),
  );

  return (
    <div className="jb-page flex h-full flex-col">
      <div className="jb-page-inner flex flex-1 flex-col gap-5 pb-20">
        <header className="jb-topbar flex-wrap">
          <div className="flex items-center gap-2.5">
            <h1 className="jb-title uppercase tracking-tight">
              {t("header.title")}
            </h1>
            {unreadCount > 0 && (
              <span className="jb-stat-value flex h-6 min-w-6 items-center justify-center rounded-full bg-arena-primary px-2 text-xs text-arena-bg shadow-[0_0_12px_rgba(124,255,79,0.4)]">
                {unreadCount}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              type="button"
              className="press jb-font-esports rounded-xl border border-arena-info/35 bg-arena-info/10 px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-arena-info transition-all hover:bg-arena-info/20 disabled:opacity-50"
            >
              {t("actions.markAllRead")}
            </button>
          )}
        </header>

        <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-6">
          <nav
            aria-label={t("header.title")}
            className="jb-esports-panel sticky top-6 hidden flex-col gap-1 p-2 lg:flex"
          >
            {NOTIFICATION_FILTER_KEYS.map(key => {
              const active = filter === key;
              const count = notifications.filter(n =>
                matchesFilter(n.type, n.read, key),
              ).length;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(key)}
                  className={cn(
                    "press flex min-h-11 items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-bold transition-colors",
                    active
                      ? "bg-arena-primary/12 text-arena-text"
                      : "text-arena-text-sec hover:bg-arena-surface-el hover:text-arena-text",
                  )}
                >
                  <span>{t(`filters.${key}`)}</span>
                  <span className="text-2xs font-extrabold tabular-nums text-arena-text-muted">
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>
          <section className="jb-esports-panel flex flex-1 flex-col">
            <div className="flex shrink-0 items-center justify-center gap-1 lg:hidden overflow-x-auto border-b border-dashed border-arena-border/80 px-4 pt-2 scrollbar-none">
              {NOTIFICATION_FILTER_KEYS.map(key => {
                const active = filter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    data-active={active}
                    onClick={() => setFilter(key)}
                    className={cn(
                      "jb-tab-underline shrink-0 px-4 py-3.5 text-[13px] tracking-wide whitespace-nowrap",
                      active
                        ? "text-arena-text"
                        : "text-arena-text-muted hover:text-arena-text-sec",
                    )}
                  >
                    {t(`filters.${key}`)}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-5">
              {filtered.length === 0 ? (
                <EmptyState
                  t={t}
                  hasFilter={filter !== "all"}
                  onShowAll={() => setFilter("all")}
                />
              ) : (
                <ul className="space-y-2.5">
                  {filtered.map(notification => (
                    <NotificationRow
                      key={notification.id}
                      notification={notification}
                      locale={locale}
                      onMarkAsRead={handleMarkAsRead}
                    />
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function NotificationRow({
  notification,
  locale,
  onMarkAsRead,
}: {
  notification: Notification;
  locale: string;
  onMarkAsRead: (id: string) => void;
}) {
  const { Icon, cls } = resolveNotificationIcon(notification.type);
  const t = useTranslations("notificationsPage");
  const timeAgo = formatRelativeTime(notification.createdAt, locale);

  return (
    <li
      role={notification.read ? undefined : "button"}
      tabIndex={notification.read ? undefined : 0}
      aria-label={
        notification.read
          ? undefined
          : `${notification.title}. ${t("actions.markRead")}`
      }
      onClick={() => !notification.read && onMarkAsRead(notification.id)}
      onKeyDown={e => {
        if ((e.key === "Enter" || e.key === " ") && !notification.read) {
          e.preventDefault();
          onMarkAsRead(notification.id);
        }
      }}
      className={cn(
        "press flex items-start gap-3.5 rounded-[14px] border p-4 transition-all duration-200 focus-visible:outline-none focus-visible:ring-inset focus-visible:ring-2 focus-visible:ring-arena-primary select-none",
        notification.read
          ? "cursor-default border-arena-border/60 bg-arena-surface/40"
          : "jb-tier-card jb-tier-primary cursor-pointer",
      )}
    >
      <div
        className={cn(
          "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl",
          cls,
        )}
      >
        <Icon size={18} strokeWidth={2.2} />
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-sm leading-snug",
            notification.read ? "text-arena-text-muted" : "text-arena-text",
          )}
        >
          {renderFormattedText(notification.title, notification.read)}
        </p>
        <span className="mt-1.5 block text-xs font-medium text-arena-text-muted">
          {timeAgo}
        </span>
      </div>

      {!notification.read && (
        <div className="mt-2 shrink-0 pl-2">
          <div className="size-2 rounded-full bg-arena-primary shadow-[0_0_8px_rgba(124,255,79,0.7)] animate-pulse" />
        </div>
      )}
    </li>
  );
}

function EmptyState({
  t,
  hasFilter,
  onShowAll,
}: {
  t: ReturnType<typeof useTranslations<"notificationsPage">>;
  hasFilter: boolean;
  onShowAll: () => void;
}) {
  const ctaClass =
    "press inline-flex min-h-11 items-center rounded-full border border-arena-border bg-arena-surface-el px-4 text-sm font-semibold text-arena-text hover:border-arena-primary";
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-[14px] border border-arena-border bg-arena-surface text-arena-text-muted">
        <Bell size={24} strokeWidth={1.5} />
      </div>
      <div>
        <p className="text-[15px] font-bold text-arena-text">
          {hasFilter ? t("emptyFilter.title") : t("empty.title")}
        </p>
        <p className="mt-1 text-[13px] text-arena-text-muted">
          {hasFilter ? t("emptyFilter.description") : t("empty.description")}
        </p>
      </div>
      {hasFilter ? (
        <button type="button" onClick={onShowAll} className={ctaClass}>
          {t("filters.all")}
        </button>
      ) : (
        <Link href="/arena/profile?sheet=notifications" className={ctaClass}>
          {t("empty.cta")}
        </Link>
      )}
    </div>
  );
}
