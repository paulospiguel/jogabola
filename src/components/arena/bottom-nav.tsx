"use client";

import { Lock, type LucideIcon } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useDevice } from "@/hooks/use-device";
import { cn } from "@/lib/utils";
import { BOTTOM_NAV_ITEMS, isBottomNavItemActive } from "./bottom-nav-items";
import { useTeamGate } from "./team-gate-context";

export function BottomNav() {
  const pathname = usePathname();
  const t = useTranslations("arenaNav");
  const { requireTeam, hasTeam, role } = useTeamGate();
  const { isMobile } = useDevice();

  const isCaptainWithoutTeam = role === "captain" && !hasTeam;

  if (!isMobile) return null;

  return (
    <nav
      id="arena-bottom-nav"
      className="fixed right-0 bottom-0 left-0 z-50 flex h-[74px] items-center justify-around border-arena-border/90 border-t bg-arena-bg-sec/95 px-1 pb-2 backdrop-blur-md"
    >
      {BOTTOM_NAV_ITEMS.map(item => {
        const isActive = isBottomNavItemActive(item.href, pathname);
        const isLocked = isCaptainWithoutTeam && item.requiresTeam;
        const Icon = item.icon;

        if (isLocked) {
          return (
            <button
              key={item.href}
              type="button"
              onClick={() => requireTeam()}
              className="press relative flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 opacity-35"
            >
              <div className="relative">
                <Icon
                  size={19}
                  strokeWidth={1.7}
                  className="text-arena-text-muted"
                />
                <Lock
                  size={9}
                  className="absolute -right-1.5 -bottom-1 text-arena-text-muted"
                />
              </div>
              <span className="max-w-full truncate text-[10px] font-medium text-arena-text-muted">
                {t(item.labelKey)}
              </span>
            </button>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className="press relative flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 no-underline"
          >
            <BottomNavLinkContent
              icon={item.icon}
              isActive={isActive}
              label={t(item.labelKey)}
            />
          </Link>
        );
      })}
    </nav>
  );
}

function BottomNavLinkContent({
  icon: Icon,
  isActive,
  label,
}: {
  icon: LucideIcon;
  isActive: boolean;
  label: string;
}) {
  const { pending } = useLinkStatus();

  return (
    <>
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-xl transition-all duration-150",
          isActive
            ? "bg-arena-primary text-arena-on-primary shadow-[0_0_16px_rgba(124,255,79,0.32)] arena-light:shadow-none"
            : "text-arena-text-muted",
          pending && "animate-pulse",
        )}
      >
        <Icon size={18} strokeWidth={isActive ? 2.3 : 1.75} />
      </span>
      <span
        className={cn(
          "jb-font-esports max-w-full truncate text-[10px] tracking-wide",
          isActive
            ? "font-extrabold text-arena-primary"
            : "font-semibold text-arena-text-muted",
          pending && "text-arena-primary",
        )}
      >
        {label}
      </span>
    </>
  );
}
