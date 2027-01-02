import { Crown } from "lucide-react";
import { cn } from "@/lib/utils";

export function OwnerBadge({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 wrap-anywhere rounded-arena-badge bg-arena-owner px-1.5 py-0.5 text-arena-label font-extrabold text-arena-night",
        className,
      )}
    >
      <Crown size={12} strokeWidth={2.2} className="shrink-0" aria-hidden />
      {label}
    </span>
  );
}
