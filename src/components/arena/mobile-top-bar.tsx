"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useUnreadNotificationsCount } from "@/hooks/use-notifications";
import { TeamSwitcher } from "./team-switcher";
import { UserMenu, type UserMenuProps } from "./user-menu";

export function MobileTopBar({ user }: Pick<UserMenuProps, "user">) {
  const pathname = usePathname();
  const home = pathname === "/arena" || pathname === "/arena/profile";
  const [top, setTop] = useState(true);
  useEffect(() => {
    if (!home) return;
    function sync() {
      setTop(window.scrollY < 12);
    }
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, [home]);
  const t = useTranslations("arenaNav");
  const { unreadCount } = useUnreadNotificationsCount();

  return (
    <header
      data-top={top}
      className="arena-mobile-header fixed top-0 right-0 left-0 z-40 flex h-16 items-center justify-between gap-[8px] bg-arena-bg px-[16px] md:hidden"
    >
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
          className="press relative flex min-h-11 min-w-[44px] items-center justify-center rounded-arena-control text-arena-text transition-colors hover:bg-arena-surface-el"
        >
          <Bell
            key={unreadCount > 0 ? unreadCount : "quiet"}
            className={unreadCount > 0 ? "motion-whistle" : undefined}
            aria-hidden="true"
            size={24}
            strokeWidth={2}
          />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="motion-pop absolute top-2 right-2 size-2.5 rounded-full bg-arena-primary ring-2 ring-arena-bg"
            />
          )}
        </Link>
        <UserMenu
          user={user}
          className="press flex min-h-11 min-w-[44px] items-center justify-center"
          onlyAvatar
        />
      </div>
    </header>
  );
}
