"use client";

import {
  Archive,
  CalendarDays,
  ChevronLeft,
  LayoutGrid,
  Plus,
  Settings2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { ClubCrestIcon } from "@/components/arena/club-crest-icon";
import { cn } from "@/lib/utils";
import { useClub } from "./club-context";
import { CLUB_LINK_BUTTON_CLASS } from "./club-ui";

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
        <Link
          href="/arena/club?choose=1"
          className="press -mt-2 mb-1 inline-flex min-h-11 items-center gap-1 text-xs font-bold text-arena-text-sec hover:text-arena-primary"
        >
          <ChevronLeft size={16} aria-hidden />
          {t("entry.myClubsLabel")}
        </Link>
        <header className="jb-topbar min-w-0 flex-wrap">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="jb-icon-tile border border-arena-primary/40 bg-arena-primary/15 text-arena-primary">
              <ClubCrestIcon size={20} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="jb-kicker">{t("kicker")}</span>
                <span className="shrink-0 rounded-[4px] border border-arena-info/35 bg-arena-info/10 px-1.5 py-px text-[10px] font-bold uppercase leading-[14px] tracking-[0.5px] text-arena-info">
                  {t(`roles.${club.isOwner ? "owner" : club.role}`)}
                </span>
              </div>
              <h1 className="jb-title min-w-0 wrap-anywhere">{club.name}</h1>
            </div>
          </div>
          {canCreateFixtures && !isArchived && (
            <Link
              href={`${base}/fixtures/new`}
              className={cn(
                CLUB_LINK_BUTTON_CLASS,
                "hidden min-h-11 shrink-0 rounded-[12px] bg-arena-primary px-4 text-sm text-arena-on-primary hover:bg-arena-primary/90 md:inline-flex",
              )}
            >
              <Plus size={16} strokeWidth={2.4} aria-hidden="true" />
              {t("calendar.newFixture")}
            </Link>
          )}
        </header>

        {isArchived && (
          <div className="mb-4 flex min-w-0 items-start gap-3 rounded-2xl border border-arena-warning/35 bg-arena-warning/10 px-4 py-3 text-xs text-arena-text-sec">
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
                  "jb-tab-underline btn-press flex min-h-11 max-w-full flex-col sm:flex-row items-center justify-center gap-1.5 py-2 text-center whitespace-normal wrap-anywhere sm:px-4 text-[clamp(10px,2.85vw,12px)] sm:text-[13px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-arena-primary",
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
