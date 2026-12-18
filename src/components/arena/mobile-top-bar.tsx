"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useUnreadNotificationsCount } from "@/hooks/use-notifications";
import { TeamSwitcher } from "./team-switcher";
import { UserMenu, type UserMenuProps } from "./user-menu";

export function MobileTopBar({ user }: Pick<UserMenuProps, "user">) {
  const t = useTranslations("arenaNav");
  const { unreadCount } = useUnreadNotificationsCount();

  return (
    <header className="fixed top-0 right-0 left-0 z-40 flex h-16 items-center justify-between gap-2 bg-arena-bg px-4 md:hidden">
      <div className="min-w-0 max-w-60 flex-1">
        <TeamSwitcher variant="header" />
      </div>
      <div className="ml-1 flex shrink-0 items-center gap-1 sm:ml-3 sm:gap-2">
        <Link
          href="/arena/notifications"
          aria-label={
            unreadCount > 0
              ? `${t("notifications")} (${unreadCount > 9 ? "9+" : unreadCount})`
              : t("notifications")
          }
          className="press relative flex min-h-11 min-w-11 items-center justify-center rounded-xl text-arena-text transition-colors hover:bg-arena-surface-el"
        >
          <Bell aria-hidden="true" size={24} strokeWidth={2} />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-2 right-2 size-2.5 rounded-full bg-arena-primary ring-2 ring-arena-bg"
            />
          )}
        </Link>
        <UserMenu
          user={user}
          className="press flex min-h-11 min-w-11 items-center justify-center"
          onlyAvatar
        />
      </div>
    </header>
  );
}
