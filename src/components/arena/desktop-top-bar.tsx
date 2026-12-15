"use client";

import { Bell, Timer } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useUnreadNotificationsCount } from "@/hooks/use-notifications";
import { cn } from "@/lib/utils";
import { TeamSwitcher } from "./team-switcher";
import { UserMenu } from "./user-menu";

export function DesktopTopBar() {
  const pathname = usePathname();
  const t = useTranslations("arenaNav");
  const { unreadCount } = useUnreadNotificationsCount();

  return (
    <header className="sticky top-0 z-30 hidden h-16 shrink-0 items-center justify-between gap-4 border-b border-arena-border/80 bg-arena-bg-sec/92 px-6 backdrop-blur-md md:flex">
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
            "press relative flex size-10 items-center justify-center rounded-xl border transition-colors",
            pathname.startsWith("/arena/notifications")
              ? "border-arena-primary/40 bg-arena-primary/12 text-arena-primary"
              : "border-arena-border bg-arena-surface text-arena-text-sec hover:border-arena-primary/30 hover:text-arena-text",
          )}
        >
          <Bell aria-hidden="true" size={17} strokeWidth={1.9} />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-arena-primary px-1 text-[10px] font-black text-arena-on-primary shadow-[0_0_10px_rgba(124,255,79,0.45)] arena-light:shadow-none"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Link>

        <Link
          href="/timer"
          aria-label={t("timer")}
          title={t("timer")}
          className="press flex size-10 items-center justify-center rounded-xl border border-arena-border bg-arena-surface text-arena-text-sec transition-colors hover:border-arena-primary/30 hover:text-arena-primary"
        >
          <Timer aria-hidden="true" size={17} strokeWidth={1.9} />
        </Link>

        <div className="ml-1 border-l border-arena-border/60 pl-2">
          <UserMenu
            onlyAvatar
            className="press flex items-center justify-center"
          />
        </div>
      </div>
    </header>
  );
}
