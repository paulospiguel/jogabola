"use client";

import { Switch as SwitchPrimitives } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/utils";

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    data-slot="switch"
    className={cn(
      "peer relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-[var(--arena-control)] bg-arena-surface-el transition-colors duration-[var(--motion-pass)] after:absolute after:-inset-x-1 after:-inset-y-3 focus-visible:ring-[3px] focus-visible:ring-arena-primary/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-arena-primary data-[state=checked]:bg-arena-primary",
      className,
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb
      data-slot="switch-thumb"
      className="pointer-events-none block h-4 w-4 rounded-full bg-arena-text-sec transition-[translate,width,margin,background-color] duration-[var(--motion-pass)] ease-[var(--ease-field)] data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-arena-on-primary data-[state=unchecked]:translate-x-[2px]"
    />
  </SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
