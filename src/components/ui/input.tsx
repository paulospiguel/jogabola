"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  isError?: boolean;
  icon?: React.ElementType;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, isError, type, icon, ...props }, ref) => {
    const Icon = icon as React.ElementType | undefined;
    const inputEl = (
      <input
        data-slot="input"
        type={type}
        aria-invalid={isError ? true : props["aria-invalid"]}
        className={cn(
          "flex h-11 w-full min-w-0 max-w-full rounded-[10px] border border-arena-border bg-arena-surface-el px-3.5 py-0 text-sm font-semibold leading-normal text-arena-text outline-none transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:font-normal placeholder:text-arena-text-muted hover:border-arena-text-muted/60 focus-visible:border-arena-primary focus-visible:ring-2 focus-visible:ring-arena-primary/25 aria-[invalid=true]:border-arena-danger aria-[invalid=true]:focus-visible:ring-arena-danger/25 disabled:cursor-not-allowed disabled:opacity-55",
          Icon && "pl-10",
          isError &&
            "border-arena-danger focus-visible:border-arena-danger focus-visible:ring-arena-danger/25",
          className,
        )}
        ref={ref}
        {...props}
      />
    );

    if (!Icon) {
      return inputEl;
    }

    return (
      <div className="relative w-full min-w-0">
        <Icon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-arena-text-muted"
        />
        {inputEl}
      </div>
    );
  },
);
Input.displayName = "Input";

export { Input };
