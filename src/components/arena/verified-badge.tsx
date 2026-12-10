"use client";

import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface VerifiedBadgeProps {
  verified?: boolean;
  variant?: "default" | "icon";
  className?: string;
}

export function VerifiedBadge({
  verified,
  variant = "default",
  className,
}: VerifiedBadgeProps) {
  const t = useTranslations();

  if (!verified) return null;

  if (variant === "icon") {
    return (
      <span
        role="img"
        className={cn(
          "inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-arena-primary/45 bg-[#0F2417] text-arena-primary",
          className,
        )}
        aria-label={t("common.verified")}
      >
        <ShieldCheck size={12} strokeWidth={2.3} aria-hidden="true" />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-arena-primary/35 bg-arena-primary/12 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-arena-primary",
        className,
      )}
    >
      <ShieldCheck size={12} strokeWidth={2.3} aria-hidden="true" />
      {t("common.verified")}
    </span>
  );
}
