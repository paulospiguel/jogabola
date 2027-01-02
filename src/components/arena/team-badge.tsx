"use client";

import { Shield } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface TeamBadgeProps {
  teamId: number;
  name: string;
  logoUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  xs: { box: "size-6 rounded-arena-badge", icon: "size-3.5" },
  sm: { box: "size-8 rounded-arena-control", icon: "size-4" },
  md: { box: "size-10 rounded-arena-control", icon: "size-5" },
  lg: { box: "size-16 rounded-arena-card", icon: "size-7" },
} as const;

export function TeamBadge({
  name,
  logoUrl,
  size = "md",
  className,
}: TeamBadgeProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const hasError = Boolean(logoUrl && failedUrl === logoUrl);

  const { box, icon } = SIZE_CLASSES[size];
  const validLogo =
    Boolean(logoUrl) &&
    !hasError &&
    (logoUrl?.startsWith("https://") ||
      logoUrl?.startsWith("http://") ||
      logoUrl?.startsWith("/"));

  if (validLogo && logoUrl) {
    return (
      <div
        className={cn(
          "relative shrink-0 overflow-hidden border border-arena-border bg-arena-surface-el",
          box,
          className,
        )}
      >
        {/* biome-ignore lint/performance/noImgElement: dynamic user-uploaded R2 team badge */}
        <img
          src={logoUrl}
          alt={name}
          className="h-full w-full object-cover"
          onError={() => setFailedUrl(logoUrl)}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center border border-arena-border bg-arena-surface-el text-arena-text-sec",
        box,
        className,
      )}
    >
      <Shield className={icon} strokeWidth={1.8} aria-hidden="true" />
    </div>
  );
}
