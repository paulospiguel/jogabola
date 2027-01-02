import type { LucideIcon } from "lucide-react";
import { JbIcon, type JbIconName } from "@/components/icons/jb/jb-icon";
import { cn } from "@/lib/utils";

export type StatTileTone =
  | "primary"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "highlight"
  | "neutral";

export interface ArenaStatTileProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: LucideIcon;
  jbIcon?: JbIconName;
  tone?: StatTileTone;
  /** "emblem" mirrors the centered icon-top gaming stats strip; "esports" mirrors the bottom-aligned big-italic profile metric cards. */
  variant?: "emblem" | "esports";
  /** Solid neon-lime spotlight card (Image 2 "Endurance" highlight card). */
  highlighted?: boolean;
  className?: string;
}

const TONE_ICON_STYLES: Record<StatTileTone, string> = {
  primary: "border-arena-primary/30 bg-arena-primary/12 text-arena-primary",
  info: "border-arena-info/30 bg-arena-info/12 text-arena-info",
  success: "border-arena-success/30 bg-arena-success/12 text-arena-success",
  warning: "border-arena-warning/30 bg-arena-warning/12 text-arena-warning",
  danger: "border-arena-danger/30 bg-arena-danger/12 text-arena-danger",
  highlight:
    "border-arena-highlight/30 bg-arena-highlight/12 text-arena-highlight",
  neutral: "border-arena-border bg-arena-surface-el text-arena-text-sec",
};

const TONE_VALUE_STYLES: Record<StatTileTone, string> = {
  primary: "text-arena-primary",
  info: "text-arena-info",
  success: "text-arena-success",
  warning: "text-arena-warning",
  danger: "text-arena-danger",
  highlight: "text-arena-highlight",
  neutral: "text-arena-text",
};

export function ArenaStatTile({
  label,
  value,
  sublabel,
  icon: Icon,
  jbIcon,
  tone = "neutral",
  variant = "esports",
  highlighted = false,
  className,
}: ArenaStatTileProps) {
  const renderIcon = (size: number, iconClassName?: string) => {
    if (jbIcon) {
      return <JbIcon name={jbIcon} size={size} className={iconClassName} />;
    }
    if (Icon) {
      return <Icon size={size} strokeWidth={2} className={iconClassName} />;
    }
    return null;
  };

  if (variant === "emblem") {
    return (
      <div
        className={cn(
          "relative flex min-w-0 flex-col items-center justify-center overflow-hidden rounded-arena-card arena-light:rounded-arena-control arena-light:shadow-none arena-light:border-transparent border px-3 py-4 text-center transition-colors",
          highlighted
            ? "border-arena-primary bg-arena-primary text-arena-on-primary shadow-sm"
            : "border-arena-border bg-arena-surface/95 arena-light:bg-arena-bg hover:border-arena-primary/35",
          className,
        )}
      >
        {!highlighted && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-[radial-gradient(ellipse_70%_70%_at_50%_0%,rgba(245,247,250,0.05),transparent_75%)]"
          />
        )}
        {(jbIcon || Icon) && (
          <div
            className={cn(
              "jb-metric-icon mb-2.5 flex size-10 items-center justify-center rounded-arena-control border arena-light:border-transparent arena-light:bg-transparent arena-light:mb-1 arena-light:size-8",
              highlighted
                ? "border-arena-bg/20 bg-arena-bg/12 text-arena-on-primary"
                : [TONE_ICON_STYLES[tone], "arena-light:text-arena-primary"],
            )}
          >
            {renderIcon(20)}
          </div>
        )}
        <div
          className={cn(
            "jb-stat-value max-w-full truncate text-arena-heading sm:text-arena-heading",
            highlighted
              ? "text-arena-on-primary"
              : [TONE_VALUE_STYLES[tone], "arena-light:text-arena-text"],
          )}
        >
          {value}
        </div>
        <div
          className={cn(
            "jb-metric-label mt-1.5 max-w-full truncate text-arena-label font-semibold tracking-wide arena-light:whitespace-normal arena-light:wrap-anywhere arena-light:text-arena-body arena-light:font-medium arena-light:tracking-normal",
            highlighted ? "text-arena-on-primary" : "text-arena-text-muted",
          )}
        >
          {label}
        </div>
        {sublabel && (
          <div
            title={sublabel}
            className={cn(
              "mt-0.5 max-w-full whitespace-normal text-arena-meta leading-tight font-medium",
              highlighted ? "text-arena-on-primary" : "text-arena-text-muted",
            )}
          >
            {sublabel}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative flex min-h-20 min-w-0 flex-col justify-center overflow-hidden rounded-arena-card border p-3 sm:justify-between transition-all duration-150 sm:min-h-[124px] sm:p-4",
        highlighted
          ? "border-arena-primary bg-arena-primary text-arena-on-primary shadow-sm arena-light:border-arena-primary/40 arena-light:bg-arena-primary/10 arena-light:text-arena-text"
          : "border-arena-border bg-arena-surface/95 arena-light:bg-arena-bg hover:border-arena-primary/35 hover:bg-arena-surface-el/80",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 max-sm:absolute max-sm:right-2 max-sm:top-2">
        {jbIcon || Icon ? (
          <span
            className={cn(
              "inline-flex size-7 shrink-0 items-center justify-center rounded-arena-control",
              highlighted
                ? "bg-arena-bg/12 text-arena-on-primary arena-light:bg-arena-primary/15 arena-light:text-arena-primary"
                : tone === "neutral"
                  ? "text-arena-primary"
                  : TONE_VALUE_STYLES[tone],
            )}
          >
            {renderIcon(16)}
          </span>
        ) : (
          <span />
        )}
      </div>

      <div className="min-w-0 sm:mt-3">
        <div
          className={cn(
            "jb-stat-value truncate text-arena-heading max-sm:pr-7 sm:text-arena-display",
            highlighted
              ? "text-arena-on-primary arena-light:text-arena-text"
              : TONE_VALUE_STYLES[tone],
          )}
        >
          {value}
        </div>
        <div
          className={cn(
            "mt-1 text-arena-body font-semibold [overflow-wrap:anywhere]",
            highlighted
              ? "text-arena-on-primary arena-light:text-arena-text-sec"
              : "text-arena-text-muted",
          )}
        >
          {label}
        </div>
        {sublabel && (
          <div
            title={sublabel}
            className={cn(
              "mt-0.5 whitespace-normal text-arena-meta leading-tight font-semibold tracking-wide uppercase",
              highlighted
                ? "text-arena-on-primary arena-light:text-arena-text-sec"
                : "text-arena-text-muted",
            )}
          >
            {sublabel}
          </div>
        )}
      </div>
    </div>
  );
}
