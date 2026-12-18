import * as React from "react";

import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        data-slot="textarea"
        className={cn(
          "flex min-h-24 w-full min-w-0 max-w-full resize-y rounded-[10px] border border-arena-border bg-arena-surface-el px-3.5 py-2.5 text-sm font-medium leading-normal text-arena-text outline-none transition-colors placeholder:font-normal placeholder:text-arena-text-muted hover:border-arena-text-muted/60 focus-visible:border-arena-primary focus-visible:ring-2 focus-visible:ring-arena-primary/25 aria-[invalid=true]:border-arena-danger aria-[invalid=true]:focus-visible:ring-arena-danger/25 disabled:cursor-not-allowed disabled:opacity-55",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
