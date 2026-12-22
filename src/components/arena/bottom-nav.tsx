"use client";

import { Lock } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Loader } from "@/components/ui/loader";
import { LoadingAnnouncement } from "@/components/ui/page-loader";
import { useDevice } from "@/hooks/use-device";
import { cn } from "@/lib/utils";
import {
  BOTTOM_NAV_ITEMS,
  type BottomNavIconComponent,
  isBottomNavItemActive,
} from "./bottom-nav-items";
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
      className="fixed right-0 bottom-0 left-0 z-50 flex min-h-[76px] items-center justify-around border-arena-border border-t bg-arena-bg px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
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
              className="press relative flex min-h-11 min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 opacity-60"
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
              <span className="max-w-full truncate text-[clamp(10px,3vw,0.75rem)] font-medium text-arena-text-muted">
                {t(item.labelKey)}
              </span>
            </button>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className="press relative flex min-h-11 min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 no-underline focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-arena-primary"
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
  icon: BottomNavIconComponent;
  isActive: boolean;
  label: string;
}) {
  const { pending } = useLinkStatus();

  return (
    <span
      className={cn(
        "flex min-h-12 w-full max-w-20 flex-col items-center justify-center gap-1 rounded-xl text-arena-text transition-colors",
        isActive &&
          "bg-green-100 dark:bg-arena-primary dark:text-arena-on-primary",
      )}
    >
      {pending ? (
        <>
          <Loader className="size-[22px]" />
          <LoadingAnnouncement />
        </>
      ) : (
        <Icon aria-hidden="true" size={22} strokeWidth={isActive ? 2.4 : 1.9} />
      )}
      <span className="max-w-full truncate text-[clamp(10px,3vw,0.75rem)] font-bold leading-tight tracking-normal">
        {label}
      </span>
    </span>
  );
}
