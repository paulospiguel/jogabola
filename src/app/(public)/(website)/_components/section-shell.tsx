"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionShellProps {
  id?: string;
  label: string;
  children: ReactNode;
  className?: string;
}

export const tacticalGridStyle = {
  backgroundImage:
    "linear-gradient(rgba(38,50,68,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(38,50,68,0.28) 1px, transparent 1px)",
  backgroundSize: "68px 68px",
  maskImage: "radial-gradient(circle at center, black 35%, transparent 85%)",
  WebkitMaskImage:
    "radial-gradient(circle at center, black 35%, transparent 85%)",
};

export const strokeTextStyle = (
  color = "rgba(245,247,250,0.88)",
  width = 1.4,
) => ({
  color: "transparent",
  WebkitTextStroke: `${width}px ${color}`,
});

export function SectionShell({
  id,
  label,
  children,
  className,
}: SectionShellProps) {
  return (
    <section
      id={id}
      aria-label={label}
      className={cn(
        "relative scroll-mt-24 overflow-hidden border-t border-arena-border bg-[#06090D] px-5 py-20 md:px-10 lg:px-16 lg:py-28",
        className,
      )}
    >
      <div className="relative z-10 mx-auto max-w-7xl">{children}</div>
    </section>
  );
}

export function SectionHeading({
  children,
  className,
  as: Tag = "h2",
}: {
  children: ReactNode;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <Tag
      className={cn(
        "max-w-4xl font-sora text-3xl leading-[1.02] font-extrabold tracking-tight text-arena-text sm:text-5xl lg:text-6xl",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
