"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";

export function TimerLoading() {
  const t = useTranslations("common");

  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 pt-4"
      aria-busy="true"
    >
      <output
        className="flex min-h-11 items-center gap-2 text-sm font-medium text-arena-text-sec"
        aria-live="polite"
      >
        <LoaderCircle
          className="size-5 animate-spin text-arena-primary"
          aria-hidden="true"
        />
        {t("loading")}
      </output>
      <div aria-hidden="true" className="mt-6 space-y-4">
        <div className="h-28 animate-pulse rounded-2xl bg-arena-surface" />
        <div className="mx-auto h-56 w-56 animate-pulse rounded-full border-8 border-arena-surface" />
        <div className="h-12 animate-pulse rounded-xl bg-arena-surface" />
      </div>
    </main>
  );
}
