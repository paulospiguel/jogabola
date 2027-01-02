"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { ClubLink } from "../_utils/club-entry";
import { CLUB_LINK_BUTTON_CLASS } from "./club-ui";

/** Links to the clubs the caller already belongs to. */
export function MyClubLinks({ clubs }: { clubs: ClubLink[] }) {
  const t = useTranslations("arenaClubCalendar.entry");
  if (clubs.length === 0) return null;
  return (
    <nav aria-label={t("myClubsLabel")} className="w-full max-w-xs">
      <h2 className="jb-section-label pt-0 text-center">{t("myClubsLabel")}</h2>
      <ul className="flex flex-col gap-1.5">
        {clubs.map(club => (
          <li key={club.id}>
            <Link
              href={`/arena/club/${club.id}`}
              className={cn(
                CLUB_LINK_BUTTON_CLASS,
                "min-h-11 w-full justify-between rounded-arena-control border border-arena-border bg-arena-surface px-3.5 text-arena-meta text-arena-text-sec hover:bg-arena-surface-el",
              )}
            >
              <span className="min-w-0 wrap-anywhere text-left">
                {t("openClub", { club: club.name })}
              </span>
              <ChevronRight className="shrink-0" size={14} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
