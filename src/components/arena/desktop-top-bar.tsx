"use client";

import { Bell, Timer } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useUnreadNotificationsCount } from "@/hooks/use-notifications";
import { cn } from "@/lib/utils";
import { TeamSwitcher } from "./team-switcher";
import { UserMenu, type UserMenuProps } from "./user-menu";

export function DesktopTopBar({ user }: Pick<UserMenuProps, "user">) {
  const pathname = usePathname();
  const t = useTranslations("arenaNav");
  const { unreadCount } = useUnreadNotificationsCount();

  return (
    <header className="sticky top-0 z-30 hidden h-16 shrink-0 items-center justify-between gap-4 border-b border-arena-border/80 bg-arena-bg px-6 md:flex">
      {/* Left: team switcher */}
      <div className="flex min-w-0 items-center">
        <div className="w-[210px] max-w-full min-w-0">
          <TeamSwitcher variant="header" />
        </div>
      </div>

      {/* Right: utility buttons, notification badge, timer shortcut, profile */}
      <div className="flex shrink-0 items-center gap-2.5">
        <Link
          href="/arena/notifications"
          aria-label={
            unreadCount > 0
              ? `${t("notifications")} (${unreadCount > 9 ? "9+" : unreadCount})`
              : t("notifications")
          }
          className={cn(
            "press relative flex size-11 items-center justify-center rounded-xl border transition-colors",
            pathname.startsWith("/arena/notifications")
              ? "border-arena-primary/40 bg-arena-primary/12 text-arena-primary"
              : "border-arena-border bg-arena-surface text-arena-text-sec hover:border-arena-primary/30 hover:text-arena-text",
          )}
        >
          <Bell aria-hidden="true" size={21} strokeWidth={1.9} />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-arena-primary px-1 text-[10px] font-black text-arena-on-primary"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>

        <button
          type="button"
          disabled
          aria-disabled="true"
          aria-label={`${t("timer")} (${t("soon")})`}
          title={`${t("timer")} · ${t("soon")}`}
          className="flex size-11 cursor-not-allowed items-center justify-center rounded-xl border border-arena-border bg-arena-surface text-arena-text-muted opacity-45"
        >
          <Timer aria-hidden="true" size={21} strokeWidth={1.9} />
        </button>

        <div className="ml-1 border-l border-arena-border/60 pl-2">
          <UserMenu
            user={user}
            onlyAvatar
            className="press flex items-center justify-center"
          />
        </div>
      </div>
    </header>
  );
}
