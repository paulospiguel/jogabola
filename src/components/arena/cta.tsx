"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";

type CtaVariant = "primary" | "secondary" | "danger" | "ghost";
type CtaSize = "sm" | "md" | "lg";

interface CtaProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: CtaVariant;
  size?: CtaSize;
  fullWidth?: boolean;
}

const variantStyles: Record<CtaVariant, string> = {
  primary:
    "bg-arena-primary text-arena-on-primary shadow-[0_0_20px_rgba(124,255,79,0.22)] arena-light:shadow-none hover:bg-arena-primary/90",
  secondary:
    "bg-arena-surface text-arena-text-sec border border-arena-border hover:border-arena-primary/35 hover:bg-arena-surface-el hover:text-arena-text",
  danger: "bg-arena-danger text-white hover:bg-arena-danger/90",
  ghost: "bg-transparent text-arena-text-muted hover:text-arena-text",
};

const sizeStyles: Record<CtaSize, string> = {
  sm: "min-h-11 px-4 text-sm rounded-[10px]",
  md: "h-11 px-5 text-sm rounded-[12px]",
  lg: "h-14 px-6 text-base rounded-[14px]",
};

export const Cta = forwardRef<HTMLButtonElement, CtaProps>(function Cta(
  {
    variant = "primary",
    size = "lg",
    fullWidth,
    className,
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
        "press jb-font-esports arena-light:min-h-11 arena-light:text-sm inline-flex items-center justify-center gap-1.5 font-extrabold tracking-wide transition-all duration-120 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50",
        variantStyles[variant],
        sizeStyles[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});
