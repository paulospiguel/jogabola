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
  compact?: boolean;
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
  compact = false,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        compact
          ? "flex min-h-20 min-w-0 flex-col items-center justify-center gap-1 px-1.5 py-3 text-center sm:px-3"
          : "flex min-h-[104px] min-w-0 flex-col justify-between p-3.5 transition-all",
        highlighted
          ? "rounded-arena-card border border-arena-primary bg-arena-primary text-arena-on-primary shadow-sm"
          : cn("jb-tier-card", tierStyles[tone]),
      )}
    >
      <div
        className={cn(
          "flex min-w-0 items-center gap-2",
          compact ? "justify-center" : "justify-between",
        )}
      >
        {Icon ? (
          <span
            className={cn(
              cn(
                "flex shrink-0 items-center justify-center rounded-arena-control border",
                compact
                  ? "hidden size-6 rounded-arena-control sm:flex"
                  : "size-8 rounded-arena-control",
              ),
              highlighted
                ? "border-arena-bg/20 bg-arena-bg/12 text-arena-on-primary"
                : toneStyles[tone],
            )}
          >
            <Icon size={compact ? 13 : 15} strokeWidth={2.3} />
          </span>
        ) : (
          <span />
        )}
        <span
          className={cn(
            cn(
              "min-w-0 font-bold",
              compact
                ? "text-arena-meta leading-tight [overflow-wrap:anywhere] sm:text-arena-body"
                : "truncate text-arena-label uppercase tracking-wider",
            ),
            highlighted ? "text-arena-on-primary" : "text-arena-text-muted",
          )}
        >
          {label}
        </span>
      </div>
      <strong
        className={cn(
          "jb-stat-value block truncate",
          compact
            ? "text-arena-section tabular-nums"
            : "mt-2 text-arena-heading",
          highlighted ? "text-arena-on-primary" : "text-arena-text",
        )}
      >
        {value}
      </strong>
    </div>
  );
}
