"use client";

import { Switch as SwitchPrimitives } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      "peer relative after:absolute after:inset-x-0 after:-inset-y-2.5 after:content-[''] focus-visible:ring-neon-primary/40 data-[state=checked]:bg-arena-primary data-[state=checked]:border-arena-primary inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-arena-control bg-arena-surface-el transition-all duration-300 focus-visible:ring-[3px] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 data-[state=unchecked]:bg-arena-surface-el",
      className,
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb
      className={cn(
        "pointer-events-none block h-4 w-4 rounded-full shadow-lg transition-transform duration-300 data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-arena-on-primary data-[state=unchecked]:translate-x-[2px] data-[state=unchecked]:bg-arena-control",
      )}
    />
  </SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
