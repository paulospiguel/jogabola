"use client";

import { forwardRef } from "react";
import { Loader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";

type CtaVariant = "primary" | "secondary" | "danger" | "ghost";
type CtaSize = "sm" | "md" | "lg";

interface CtaProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: CtaVariant;
  size?: CtaSize;
  fullWidth?: boolean;
  /** Shows the loader, disables the button and marks it busy. */
  loading?: boolean;
}

const variantStyles: Record<CtaVariant, string> = {
  primary:
    "bg-arena-primary text-arena-on-primary shadow-sm hover:bg-arena-primary/90",
  secondary:
    "bg-arena-surface text-arena-text-sec border border-arena-border hover:border-arena-primary/35 hover:bg-arena-surface-el hover:text-arena-text",
  danger: "bg-arena-danger text-arena-on-primary hover:bg-arena-danger/90",
  ghost: "bg-transparent text-arena-text-muted hover:text-arena-text",
};

const sizeStyles: Record<CtaSize, string> = {
  sm: "min-h-11 px-4 text-arena-body rounded-arena-control",
  md: "min-h-11 px-5 text-arena-body rounded-arena-control",
  lg: "min-h-12 px-6 text-arena-section rounded-arena-card",
};

export const Cta = forwardRef<HTMLButtonElement, CtaProps>(function Cta(
  {
    variant = "primary",
    size = "lg",
    fullWidth,
    className,
    loading = false,
    disabled,
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        "press jb-font-esports inline-flex items-center justify-center gap-1.5 font-bold tracking-normal transition-colors duration-120 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arena-primary disabled:cursor-not-allowed disabled:opacity-50",
        variantStyles[variant],
        sizeStyles[size],
        fullWidth && "w-full",
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader />}
      {children}
    </button>
  );
});
