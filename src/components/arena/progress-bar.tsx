"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showPercent?: boolean;
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  label,
  showPercent = true,
  className,
}: ProgressBarProps) {
  const t = useTranslations("common");
  const pct = Math.max(0, Math.min(100, (value / max) * 100));

  return (
    <div className={cn("w-full", className)}>
      {(label || showPercent) && (
        <div className="mb-2 flex items-center justify-between text-arena-label font-semibold">
          {label && <span className="text-arena-primary">{label}</span>}
          {showPercent && (
            <span className="text-arena-primary">
              {t("percentCompleted", { percent: Math.round(pct) })}
            </span>
          )}
        </div>
      )}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-arena-surface-el">
        <div
          className="h-full origin-left transition-transform duration-[var(--motion-sheet)] ease-[var(--ease-field)]"
          style={{
            transform: `scaleX(${pct / 100})`,
            background:
              "linear-gradient(90deg, #A855F7 0%, #38BDF8 50%, #7CFF4F 100%)",
          }}
        />
      </div>
    </div>
  );
}
