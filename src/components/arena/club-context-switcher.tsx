"use client";

import { ChevronDown, Shield } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMyClubs } from "@/app/(mobile)/(protected)/arena/club/_hooks/use-club-calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ClubCrestIcon } from "./club-crest-icon";

interface ClubContextSwitcherProps {
  routeClubId?: string;
}

const itemClass =
  "press min-h-11 cursor-pointer rounded-arena-control px-2.5 py-2 text-arena-body text-arena-text focus:bg-arena-surface-el focus:text-arena-text";

export function ClubContextSwitcher({ routeClubId }: ClubContextSwitcherProps) {
  const nav = useTranslations("arenaNav");
  const t = useTranslations("arenaClubCalendar");
  const workspace = useTranslations("clubWorkspace");
  const { data: clubs = [] } = useMyClubs(true, true);
  const active = clubs.find(club => String(club.id) === routeClubId);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="arena-team-pick press flex h-11 w-full min-w-0 items-center rounded-arena-control text-arena-text transition-colors hover:text-arena-primary"
        >
          <ClubCrestIcon
            className="size-6 shrink-0 text-arena-primary"
            aria-hidden
          />
          <span className="min-w-0 flex-1 truncate text-left">
            {active ? active.name : t("entry.myClubsLabel")}
            {active && (
              <small className="mt-0.5 block truncate text-arena-meta font-medium leading-tight text-arena-text-sec">
                {active.archivedAt ? workspace("archived") : nav("club")}
              </small>
            )}
          </span>
          <ChevronDown className="size-5 shrink-0" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="max-h-[var(--radix-dropdown-menu-content-available-height)] w-[min(18.5rem,calc(100vw-2rem))] overflow-y-auto rounded-arena-control border border-arena-border bg-arena-surface p-1 shadow-xl"
        align="start"
        sideOffset={6}
      >
        {clubs.length > 0 && (
          <DropdownMenuLabel className="px-2 py-1 text-arena-meta font-bold uppercase tracking-widest text-arena-text-muted">
            {t("entry.myClubsLabel")}
          </DropdownMenuLabel>
        )}
        {clubs.map(club => (
          <DropdownMenuItem key={club.id} asChild>
            <Link
              href={`/arena/club/${club.id}`}
              aria-current={club.id === active?.id ? "true" : undefined}
              className={itemClass}
            >
              <ClubCrestIcon className="size-4 shrink-0" aria-hidden />
              <span className="wrap-anywhere">{club.name}</span>
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem asChild>
          <Link href="/arena/club?choose=1" className={itemClass}>
            <ClubCrestIcon className="size-4 shrink-0" aria-hidden />
            {workspace("choose")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="bg-arena-border" />
        <DropdownMenuItem asChild>
          <Link href="/arena" className={itemClass}>
            <Shield className="size-4 shrink-0" aria-hidden />
            {nav("arena")}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
