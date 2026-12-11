"use client";

import { Shield } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { avatarColor } from "./tokens";

interface TeamBadgeProps {
  teamId: number;
  name: string;
  logoUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  xs: { box: "size-6 rounded-md", icon: "size-3.5" },
  sm: { box: "size-8 rounded-lg", icon: "size-4" },
  md: { box: "size-10 rounded-xl", icon: "size-5" },
  lg: { box: "size-16 rounded-2xl", icon: "size-7" },
} as const;

export function TeamBadge({
  teamId,
  name,
  logoUrl,
  size = "md",
  className,
}: TeamBadgeProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const hasError = Boolean(logoUrl && failedUrl === logoUrl);

  const color = avatarColor(teamId);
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
        "flex shrink-0 items-center justify-center",
        box,
        className,
      )}
      style={{
        backgroundColor: `${color}15`,
        border: `1px solid ${color}35`,
      }}
    >
      <Shield
        className={icon}
        style={{ color }}
        strokeWidth={1.8}
        aria-hidden="true"
      />
    </div>
  );
}
