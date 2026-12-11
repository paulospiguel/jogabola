"use client";

import { useState } from "react";
import { CircleFlag } from "react-circle-flags";
import { cn } from "@/lib/utils";

const LOCALE_TO_COUNTRY: Record<string, string> = {
  pt: "pt",
  "pt-pt": "pt",
  "pt-br": "br",
  en: "gb",
  "en-gb": "gb",
  "en-us": "us",
  es: "es",
  fr: "fr",
};

/** Normalizes an ISO-2 country code or app locale (e.g. "pt", "PT", "en") to a lowercase ISO-2 flag code. */
export function resolveCountryCode(
  nationality?: string | null,
  fallback = "pt",
): string {
  const raw = (nationality ?? "").trim().toLowerCase();
  if (!raw) return fallback;
  if (LOCALE_TO_COUNTRY[raw]) return LOCALE_TO_COUNTRY[raw];
  if (/^[a-z]{2}$/.test(raw)) return raw;
  const parts = raw.split(/[-_]/);
  if (parts.length > 1 && /^[a-z]{2}$/.test(parts[parts.length - 1])) {
    return parts[parts.length - 1];
  }
  return fallback;
}

/** Converts an ISO-2 code like "pt" into its regional-indicator flag emoji fallback ("🇵🇹"). */
function toFlagEmoji(code: string): string {
  const upper = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return "🏳️";
  return String.fromCodePoint(
    ...[...upper].map(ch => 0x1f1e6 + ch.charCodeAt(0) - 65),
  );
}

interface NationalityFlagProps {
  nationality?: string | null;
  size?: number;
  className?: string;
}

export function NationalityFlag({
  nationality,
  size = 18,
  className,
}: NationalityFlagProps) {
  const [failed, setFailed] = useState(false);
  const code = resolveCountryCode(nationality);
  const label = code.toUpperCase();

  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-arena-bg bg-arena-bg ring-1 ring-arena-border/80 shadow-sm",
        className,
      )}
      style={{ width: size, height: size }}
      title={label}
    >
      {failed ? (
        <span
          className="leading-none select-none"
          style={{ fontSize: Math.max(10, Math.round(size * 0.72)) }}
          aria-hidden="true"
        >
          {toFlagEmoji(code)}
        </span>
      ) : (
        <CircleFlag
          countryCode={code}
          width={size}
          height={size}
          alt=""
          aria-hidden="true"
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
