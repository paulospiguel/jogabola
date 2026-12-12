"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

interface ScreenHeaderProps {
  title: string;
  backHref?: string;
  right?: React.ReactNode;
}

export function ScreenHeader({ title, backHref, right }: ScreenHeaderProps) {
  const router = useRouter();
  const t = useTranslations("common");

  const backClass =
    "press flex size-11 shrink-0 items-center justify-center rounded-[8px] bg-arena-primary text-arena-bg shadow-[0_0_14px_rgba(124,255,79,0.26)] transition-colors hover:bg-arena-primary/90 sm:size-8";

  return (
    <div className="sticky top-0 z-40 flex shrink-0 items-center gap-3 border-arena-border/80 border-b bg-arena-bg/92 px-5 pt-3 pb-2.5 backdrop-blur-md">
      {backHref ? (
        <Link href={backHref} aria-label={t("back")} className={backClass}>
          <ChevronLeft size={18} strokeWidth={2.8} />
        </Link>
      ) : (
        <button
          className={backClass}
          onClick={() => router.back()}
          type="button"
          aria-label={t("back")}
        >
          <ChevronLeft size={18} strokeWidth={2.8} />
        </button>
      )}
      <h1 className="jb-font-esports flex-1 truncate text-[18px] font-extrabold italic tracking-tight text-arena-text">
        {title}
      </h1>
      {right}
    </div>
  );
}
