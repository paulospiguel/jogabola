"use client";

import {
  Bell,
  Calendar,
  Flag,
  Shield,
  Timer,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useUnreadNotificationsCount } from "@/hooks/use-notifications";
import { useTeams } from "@/hooks/use-teams";
import { FEATURES } from "@/lib/features";
import { cn } from "@/lib/utils";
import { TeamSwitcher } from "./team-switcher";
import { UserMenu } from "./user-menu";

const TOP_NAV_ITEMS = [
  { href: "/arena", labelKey: "dashboard", icon: Shield },
  { href: "/arena/events", labelKey: "events", icon: Calendar },
  { href: "/arena/squads", labelKey: "squads", icon: Users },
  { href: "/arena/payments", labelKey: "payments", icon: Wallet },
  ...(FEATURES.clubCalendar
    ? [{ href: "/arena/club", labelKey: "club", icon: Flag }]
    : []),
];

export function DesktopTopBar() {
  const pathname = usePathname();
  const t = useTranslations("arenaNav");
  const { unreadCount } = useUnreadNotificationsCount();
  const { activeTeam } = useTeams();

  return (
    <header className="sticky top-0 z-30 hidden h-16 shrink-0 items-center justify-between gap-4 border-b border-arena-border/80 bg-arena-bg-sec/92 px-6 backdrop-blur-md md:flex">
      {/* Left: horizontal gaming nav tabs with bottom lime indicator (Image 1 top bar) */}
      <div className="flex min-w-0 items-center gap-5">
        <div className="w-[210px] shrink-0">
          <TeamSwitcher variant="header" />
        </div>

        <nav
          aria-label="Arena navigation"
          className="flex h-16 items-center gap-1"
        >
          {TOP_NAV_ITEMS.map(item => {
            const isActive =
              item.href === "/arena"
                ? pathname === "/arena"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                data-active={isActive}
                className={cn(
                  "jb-tab-underline flex h-16 items-center gap-2 px-3.5 text-[13px] tracking-wide transition-colors",
                  isActive
                    ? "text-arena-text"
                    : "text-arena-text-muted hover:text-arena-text-sec",
                )}
              >
                <Icon
                  size={15}
                  strokeWidth={isActive ? 2.2 : 1.8}
                  className={cn(
                    isActive ? "text-arena-primary" : "text-arena-text-muted",
                  )}
                />
                <span>{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Right: utility buttons, notification badge, timer shortcut, profile */}
      <div className="flex shrink-0 items-center gap-2.5">
        <Link
          href="/arena/notifications"
          aria-label={t("notifications")}
          className={cn(
            "press relative flex size-10 items-center justify-center rounded-xl border transition-colors",
            pathname.startsWith("/arena/notifications")
              ? "border-arena-primary/40 bg-arena-primary/12 text-arena-primary"
              : "border-arena-border bg-arena-surface text-arena-text-sec hover:border-arena-primary/30 hover:text-arena-text",
          )}
        >
          <Bell size={17} strokeWidth={1.9} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-arena-primary px-1 text-[10px] font-black text-arena-bg shadow-[0_0_10px_rgba(124,255,79,0.45)]">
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
          <Timer size={17} strokeWidth={1.9} />
        </Link>

        {activeTeam && (
          <Link
            href="/arena/events"
            className="press jb-font-esports hidden h-10 items-center gap-2 rounded-xl bg-arena-primary px-4 text-[12px] font-extrabold uppercase tracking-wide text-arena-bg shadow-[0_0_20px_rgba(124,255,79,0.25)] transition-all hover:bg-arena-primary/90 lg:inline-flex"
          >
            <Calendar size={14} strokeWidth={2.5} />
            {t("events")}
          </Link>
        )}

        <div className="ml-1 pl-2 border-l border-arena-border/60">
          <UserMenu
            onlyAvatar
            className="press flex items-center justify-center"
          />
        </div>
      </div>
    </header>
  );
}
