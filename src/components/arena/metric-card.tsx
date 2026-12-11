import { cn } from "@/lib/utils";

type MetricCardTone =
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral";

type MetricCardProps = {
  label: string;
  value: string | number;
  icon?: React.ElementType;
  tone?: MetricCardTone;
  highlighted?: boolean;
};

const toneStyles: Record<MetricCardTone, string> = {
  primary: "border-arena-primary/30 bg-arena-primary/12 text-arena-primary",
  success: "border-arena-success/30 bg-arena-success/12 text-arena-success",
  warning: "border-arena-warning/30 bg-arena-warning/12 text-arena-warning",
  danger: "border-arena-danger/30 bg-arena-danger/12 text-arena-danger",
  info: "border-arena-info/30 bg-arena-info/12 text-arena-info",
  neutral: "border-arena-border bg-arena-surface-el text-arena-text-muted",
};

const tierStyles: Record<MetricCardTone, string> = {
  primary: "jb-tier-primary",
  success: "jb-tier-success",
  warning: "jb-tier-warning",
  danger: "jb-tier-danger",
  info: "jb-tier-info",
  neutral: "jb-tier-neutral",
};

export function MetricCard({
  label,
  value,
  icon: Icon,
  tone = "neutral",
  highlighted = false,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        "flex min-h-[104px] min-w-0 flex-col justify-between p-3.5 transition-all",
        highlighted
          ? "rounded-[16px] border border-arena-primary bg-arena-primary text-arena-bg shadow-[0_8px_28px_rgba(124,255,79,0.22)]"
          : cn("jb-tier-card", tierStyles[tone]),
      )}
    >
      <div className="flex items-center justify-between gap-2">
        {Icon ? (
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-xl border",
              highlighted
                ? "border-arena-bg/20 bg-arena-bg/12 text-arena-bg"
                : toneStyles[tone],
            )}
          >
            <Icon size={15} strokeWidth={2.3} />
          </span>
        ) : (
          <span />
        )}
        <span
          className={cn(
            "min-w-0 truncate text-[10px] font-extrabold uppercase tracking-wider",
            highlighted ? "text-arena-bg/80" : "text-arena-text-muted",
          )}
        >
          {label}
        </span>
      </div>
      <strong
        className={cn(
          "jb-stat-value mt-2 block truncate text-[26px]",
          highlighted ? "text-arena-bg" : "text-arena-text",
        )}
      >
        {value}
      </strong>
    </div>
  );
}
