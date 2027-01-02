"use client";

import { ChevronRight, Share2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

/** Entry point to the shareable player profile. */
export function ProfilePublicCard() {
  const t = useTranslations("playerProfile.entry");

  return (
    <Link
      href="/arena/profile/public"
      className="press flex items-center gap-3 rounded-arena-card border border-arena-primary/35 bg-arena-primary/10 p-4"
    >
      <Share2
        aria-hidden="true"
        className="size-5 shrink-0 text-arena-primary"
      />
      <span className="min-w-0 flex-1">
        <span className="jb-font-esports block font-bold text-arena-body text-arena-text">
          {t("title")}
        </span>
        <span className="text-arena-meta text-arena-text-sec">{t("sub")}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1 font-bold text-arena-meta text-arena-primary">
        {t("cta")}
        <ChevronRight aria-hidden="true" className="size-4" />
      </span>
    </Link>
  );
}
