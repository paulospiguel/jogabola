"use client";

import { Crown, Shield, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { JbIcon, type JbIconName } from "@/components/icons/jb/jb-icon";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { StaffTitle } from "@/lib/staff-permissions";
import { avatarColor, initials } from "./tokens";

/** Contextual seal shown on the avatar's top-right corner. */
export type JbAvatarBadge = "verified" | "staff" | "owner" | StaffTitle;

/** Staff seal variations: each title gets its own glyph inside the shield. */
const STAFF_BADGE_ICON: Record<StaffTitle, JbIconName> = {
  coach: "whistle",
  director: "tactics",
  finance: "card",
  secretary: "secretary",
  other: "squad",
};

const STAFF_TITLES: readonly StaffTitle[] = [
  "coach",
  "director",
  "finance",
  "secretary",
  "other",
];

function isStaffTitle(badge: JbAvatarBadge): badge is StaffTitle {
  return (STAFF_TITLES as readonly string[]).includes(badge);
}

interface JbAvatarProps {
  name: string;
  size?: number;
  id?: number | string;
  className?: string;
  image?: string | null;
  /** Overlay seal: gold check (verified), green shield (staff) or crown (owner). */
  badge?: JbAvatarBadge | null;
  /** "neutral" uses a dark elevated crest fill that harmonizes with tier-colored cards. */
  fallbackStyle?: "colored" | "neutral";
}

const INK = "#0B0F14";

/** Picks black or white ink for a solid avatar fill (WCAG relative luminance). */
function inkOn(hex: string): string {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map(index => {
    const channel = Number.parseInt(value.slice(index, index + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance =
    0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  return luminance > 0.3 ? INK : "#FFFFFF";
}

export function JbAvatar({
  name,
  size = 36,
  id = 1,
  className,
  image,
  badge = null,
  fallbackStyle = "colored",
}: JbAvatarProps) {
  const t = useTranslations();
  const col = avatarColor(id);
  const ini = initials(name);
  const ink = inkOn(col);
  const [hasError, setHasError] = useState(false);

  const isValidImage =
    image &&
    image !== "null" &&
    image !== "undefined" &&
    image !== "" &&
    (image.startsWith("http://") ||
      image.startsWith("https://") ||
      image.startsWith("/") ||
      image.startsWith("data:"));

  const shouldRenderImage = isValidImage && !hasError;

  const badgePx = Math.min(24, Math.max(15, Math.round(size * 0.31)));
  const badgeOffset = -Math.round(badgePx * 0.16);

  const badgeLabel =
    badge === "verified"
      ? t("common.verified")
      : badge === "owner"
        ? t("teamStaff.owner")
        : badge === "staff"
          ? t("teamStaff.badge")
          : badge && isStaffTitle(badge)
            ? t(`teamStaff.titles.${badge}`)
            : null;

  const staffIcon: JbIconName | null =
    badge === "staff"
      ? "squad"
      : badge && isStaffTitle(badge)
        ? STAFF_BADGE_ICON[badge]
        : null;

  return (
    <span className="relative inline-flex shrink-0">
      <Avatar
        className={className}
        style={{
          width: size,
          height: size,
          border:
            fallbackStyle === "neutral"
              ? "1.5px solid color-mix(in srgb, var(--jb-tier, #263244) 55%, #263244)"
              : `1.5px solid ${col}55`,
        }}
      >
        {shouldRenderImage && (
          <AvatarImage
            src={image}
            alt={name}
            className="object-cover"
            onError={() => setHasError(true)}
          />
        )}
        <AvatarFallback
          style={
            fallbackStyle === "neutral"
              ? {
                  background:
                    "radial-gradient(circle at 35% 25%, #243041 0%, #151C26 65%, #0B0F14 100%)",
                  color: "#F5F7FA",
                  fontSize: size * 0.34,
                  fontWeight: 800,
                  letterSpacing: "0.03em",
                }
              : {
                  background: `linear-gradient(160deg, ${col} 0%, ${col} 58%, rgba(11,15,20,0.42) 150%)`,
                  color: ink,
                  fontSize: size * 0.34,
                  fontWeight: 800,
                  letterSpacing: "0.02em",
                  textShadow:
                    ink === "#FFFFFF" ? "0 1px 2px rgba(0,0,0,0.35)" : "none",
                }
          }
        >
          {ini}
        </AvatarFallback>
      </Avatar>

      {badge && badgeLabel && (
        <span
          role="img"
          aria-label={badgeLabel}
          title={badgeLabel}
          className="pointer-events-none absolute z-10 flex items-center justify-center"
          style={{
            width: badgePx,
            height: badgePx,
            top: badgeOffset,
            right: badgeOffset,
          }}
        >
          {badge === "verified" ? (
            <span className="flex size-full items-center justify-center rounded-full border border-arena-primary/55 bg-[#0F2417] text-arena-primary shadow-[0_2px_8px_rgba(0,0,0,0.65)] ring-2 ring-arena-bg">
              <ShieldCheck
                size={Math.round(badgePx * 0.6)}
                strokeWidth={2.3}
                aria-hidden="true"
              />
            </span>
          ) : (
            <span className="relative flex size-full items-center justify-center">
              <Shield
                size={badgePx}
                strokeWidth={1.6}
                fill="currentColor"
                className="text-arena-primary drop-shadow-[0_1px_3px_rgba(0,0,0,0.5)]"
                stroke="rgba(11,15,20,0.5)"
                aria-hidden="true"
              />
              {badge === "owner" ? (
                <Crown
                  size={Math.round(badgePx * 0.46)}
                  strokeWidth={2.6}
                  className="absolute text-arena-bg"
                  aria-hidden="true"
                />
              ) : staffIcon ? (
                <JbIcon
                  name={staffIcon}
                  size={Math.round(badgePx * 0.55)}
                  strokeWidth={2.6}
                  accent={false}
                  className="absolute text-arena-bg"
                />
              ) : null}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
