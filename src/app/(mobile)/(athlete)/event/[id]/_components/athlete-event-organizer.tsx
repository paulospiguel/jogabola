"use client";

import { MapPin, Shield } from "lucide-react";
import type { useTranslations } from "next-intl";
import { useState } from "react";
import { JbAvatar } from "@/components/arena/avatar";
import type { EventOrganizerInfo } from "@/db/queries/events";

type T = ReturnType<typeof useTranslations<"athleteEventPublic">>;

interface AthleteEventOrganizerProps {
  organizer: EventOrganizerInfo | null;
  teamName?: string;
  t: T;
}

export function AthleteEventOrganizer({
  organizer,
  teamName,
  t,
}: AthleteEventOrganizerProps) {
  const [logoError, setLogoError] = useState(false);

  const resolvedTeamName = organizer?.teamName ?? teamName;
  const ownerName = organizer?.ownerName;

  if (!resolvedTeamName && !ownerName) {
    return null;
  }

  const displayName = ownerName ?? resolvedTeamName ?? t("labels.organizer");
  const avatarId = organizer?.ownerId ?? organizer?.teamId ?? displayName;
  const showTeamLogo = Boolean(organizer?.teamLogoUrl && !logoError);

  return (
    <div className="mb-4 flex items-center gap-3 rounded-2xl border border-arena-border/60 bg-arena-surface/75 px-3.5 py-3 transition-colors hover:border-arena-border">
      <JbAvatar
        id={avatarId}
        name={displayName}
        image={organizer?.ownerImage}
        verified={organizer?.ownerVerified}
        size={40}
        className="shrink-0"
      />

      <div className="min-w-0 flex-1">
        <p className="text-[11px] arena-pilot:text-xs font-semibold uppercase tracking-wider text-arena-text-muted">
          {t("labels.organizedBy")}
        </p>
        <p className="truncate text-sm arena-pilot:text-base font-bold text-arena-text">
          {displayName}
        </p>
        {ownerName && resolvedTeamName && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs arena-pilot:text-sm text-arena-text-sec">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
              {showTeamLogo && organizer?.teamLogoUrl ? (
                /* biome-ignore lint/performance/noImgElement: dynamic user-uploaded team logo */
                <img
                  src={organizer.teamLogoUrl}
                  alt={resolvedTeamName}
                  onError={() => setLogoError(true)}
                  className="size-4 shrink-0 rounded-full object-cover ring-1 ring-arena-border"
                />
              ) : (
                <Shield
                  size={12}
                  strokeWidth={2}
                  className="shrink-0 text-arena-primary"
                  aria-hidden="true"
                />
              )}
              <span className="truncate">{resolvedTeamName}</span>
            </span>
            {organizer?.teamLocation && (
              <span className="inline-flex min-w-0 items-center gap-1 text-arena-text-muted">
                <span aria-hidden="true">·</span>
                <MapPin
                  size={11}
                  strokeWidth={2}
                  className="shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">{organizer.teamLocation}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
