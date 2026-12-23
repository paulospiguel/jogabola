"use client";

import {
  Archive,
  CalendarDays,
  LayoutGrid,
  Plus,
  Settings2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { OwnerBadge } from "@/components/arena/owner-badge";
import {
  SCREEN_HEADER_PRIMARY_ACTION,
  ScreenHeader,
} from "@/components/arena/screen-header";
import { cn } from "@/lib/utils";
import { useClub } from "./club-context";

/** Club header with role badge and the calendar / settings sub-navigation. */
export function ClubShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("arenaClubCalendar");
  const w = useTranslations("clubWorkspace");
  const tLifecycle = useTranslations("clubLifecycle");
  const pathname = usePathname();
  const { club, canCreateFixtures } = useClub();
  const base = `/arena/club/${club.id}`;
  const isArchived = club.archivedAt !== null;

  const tabs = [
    { href: base, label: w("overview"), icon: LayoutGrid },
    { href: `${base}/teams`, label: w("teams"), icon: Users },
    { href: `${base}/calendar`, label: t("nav.calendar"), icon: CalendarDays },
    {
      href: `${base}/settings`,
      label: w("settings"),
      icon: Settings2,
    },
  ];

  return (
    <div className="jb-page w-full min-w-0 max-w-full overflow-x-hidden">
      <div className="jb-page-inner w-full min-w-0 max-w-full">
        <ScreenHeader
          className="mb-4"
          title={club.name}
          back={{
            href: "/arena/club?choose=1",
            label: t("entry.myClubsLabel"),
          }}
          eyebrow={
            <>
              {t("kicker")}
              {club.isOwner ? (
                <OwnerBadge label={t("roles.owner")} />
              ) : (
                <span className="rounded-arena-badge border border-arena-border bg-arena-surface-el px-1.5 py-0.5 text-arena-label font-bold">
                  {t(`roles.${club.role}`)}
                </span>
              )}
            </>
          }
          actions={
            canCreateFixtures &&
            !isArchived && (
              <Link
                href={`${base}/fixtures/new`}
                className={cn(
                  SCREEN_HEADER_PRIMARY_ACTION,
                  "hidden md:inline-flex",
                )}
              >
                <Plus size={16} strokeWidth={2.4} aria-hidden />
                {t("calendar.newFixture")}
              </Link>
            )
          }
        />

        {isArchived && (
          <div className="mb-4 flex min-w-0 items-start gap-3 rounded-arena-card border border-arena-warning/35 bg-arena-warning/10 px-4 py-3 text-arena-meta text-arena-text-sec">
            <Archive
              size={16}
              className="mt-0.5 shrink-0 text-arena-warning"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 break-words">
              <p className="font-bold text-arena-text">
                {tLifecycle("shellArchivedBanner.title")}
              </p>
              <p className="mt-0.5">
                {tLifecycle("shellArchivedBanner.description")}
              </p>
            </div>
          </div>
        )}

        <nav
          aria-label={t("nav.label")}
          className="mb-5 grid grid-cols-4 w-full min-w-0 border-b border-arena-border sm:flex sm:gap-1"
        >
          {tabs.map(tab => {
            const active =
              pathname === tab.href ||
              (tab.href === `${base}/calendar` &&
                pathname.startsWith(`${base}/fixtures/`));
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                data-active={active}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "jb-tab-underline btn-press flex min-h-11 max-w-full flex-col sm:flex-row items-center justify-center gap-1.5 py-2 text-center whitespace-normal wrap-anywhere sm:px-4 text-arena-label sm:text-arena-body transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-arena-primary",
                  active
                    ? "text-arena-text"
                    : "text-arena-text-muted hover:text-arena-text-sec",
                )}
              >
                <Icon
                  size={17}
                  strokeWidth={1.9}
                  className={cn(active && "text-arena-primary")}
                  aria-hidden="true"
                />
                {tab.label}
              </Link>
            );
          })}
        </nav>

        {children}
      </div>
    </div>
  );
}
