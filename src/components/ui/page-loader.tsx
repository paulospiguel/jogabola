"use client";

import { useTranslations } from "next-intl";
import { Loader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";

interface LoadingLabelProps {
  label?: string;
  className?: string;
}

/** Centred wait for a screen or panel whose layout is not known yet. */
export function PageLoader({ label, className }: LoadingLabelProps) {
  const t = useTranslations("common");

  return (
    <output
      className={cn(
        "flex w-full flex-col items-center justify-center gap-4 px-6 py-16 text-center",
        className,
      )}
    >
      <Loader size="lg" className="text-arena-primary" />
      <span className="font-display text-xl font-bold text-arena-text">
        {label ?? t("loading")}
      </span>
    </output>
  );
}

/** Inline wait next to a heading, over skeletons or inside a section. */
export function LoadingStatus({ label, className }: LoadingLabelProps) {
  const t = useTranslations("common");

  return (
    <output
      className={cn(
        "inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium text-arena-primary",
        className,
      )}
    >
      <Loader />
      {label ?? t("loading")}
    </output>
  );
}

/** Screen-reader announcement for a wait shown only as skeletons. */
export function LoadingAnnouncement({
  label,
}: Pick<LoadingLabelProps, "label">) {
  const t = useTranslations("common");

  return <output className="sr-only">{label ?? t("loading")}</output>;
}
