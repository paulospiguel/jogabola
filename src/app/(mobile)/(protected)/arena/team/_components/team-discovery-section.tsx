"use client";

import {
  AlertCircle,
  Compass,
  Send,
  Swords,
  Trophy,
  UserPlus,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { TeamDiscoveryConfig } from "@/actions/team-settings.actions";
import { Switch } from "@/components/ui/switch";
import { RadiusSlider } from "./radius-slider";

interface TeamDiscoverySectionProps {
  value: TeamDiscoveryConfig;
  teamLocation: string;
  canEdit: boolean;
  onChange: (patch: Partial<TeamDiscoveryConfig>) => void;
}

const MATCH_RADIUS_PRESETS = [5, 15, 25, 50, 100] as const;
const ATHLETE_RADIUS_PRESETS = [5, 10, 15, 30, 50] as const;

interface ToggleRowProps {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
}

function ToggleRow({
  id,
  title,
  description,
  checked,
  disabled,
  onCheckedChange,
}: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer space-y-0.5">
        <span className="block text-arena-body font-semibold text-arena-text">
          {title}
        </span>
        <span className="block text-arena-meta leading-relaxed text-arena-text-muted">
          {description}
        </span>
      </label>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        className="mt-0.5 shrink-0 border-transparent data-[state=checked]:bg-arena-primary data-[state=unchecked]:bg-arena-border"
      />
    </div>
  );
}

export function TeamDiscoverySection({
  value,
  teamLocation,
  canEdit,
  onChange,
}: TeamDiscoverySectionProps) {
  const t = useTranslations("teamSettings.discovery");
  const anyDiscoveryEnabled =
    value.discoverableForMatches ||
    value.discoverableForCompetitions ||
    value.discoverableForAthletes;

  return (
    <div className="space-y-5">
      {anyDiscoveryEnabled && !teamLocation.trim() && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-arena-control border border-arena-warning/30 bg-arena-warning/10 px-3.5 py-3 text-arena-meta text-arena-warning"
        >
          <AlertCircle
            size={15}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <span>{t("missingLocationWarning")}</span>
        </div>
      )}

      {/* Matches & Competitions Discovery */}
      <section className="jb-card overflow-hidden">
        <div className="flex items-center gap-3 border-b border-arena-border bg-arena-surface-el/30 p-4">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-arena-control bg-arena-primary/10 text-arena-primary">
            <Swords size={18} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-arena-body font-bold text-arena-text">
              {t("matches.title")}
            </h2>
            <p className="text-arena-meta text-arena-text-muted">
              {t("matches.description")}
            </p>
          </div>
        </div>

        <div className="space-y-4 p-4">
          <div className="divide-y divide-arena-border/50">
            <ToggleRow
              id="ts-discover-matches"
              title={t("matches.discoverableMatches")}
              description={t("matches.discoverableMatchesHelp")}
              checked={value.discoverableForMatches}
              disabled={!canEdit}
              onCheckedChange={discoverableForMatches =>
                onChange({ discoverableForMatches })
              }
            />
            <ToggleRow
              id="ts-discover-competitions"
              title={t("matches.discoverableCompetitions")}
              description={t("matches.discoverableCompetitionsHelp")}
              checked={value.discoverableForCompetitions}
              disabled={!canEdit}
              onCheckedChange={discoverableForCompetitions =>
                onChange({ discoverableForCompetitions })
              }
            />
          </div>

          <RadiusSlider
            id="ts-match-radius"
            label={t("matches.radiusLabel")}
            description={t("matches.radiusHelp")}
            value={value.matchSearchRadiusKm}
            presets={MATCH_RADIUS_PRESETS}
            disabled={!canEdit}
            onChange={matchSearchRadiusKm => onChange({ matchSearchRadiusKm })}
          />

          <div className="rounded-arena-control border border-arena-border/80 bg-arena-bg-sec/40 p-3.5">
            <div className="mb-3 flex items-center gap-2 text-arena-label font-bold uppercase tracking-wider text-arena-text-muted">
              <Send size={12} aria-hidden="true" />
              <span>{t("matches.interactionsTitle")}</span>
            </div>
            <div className="divide-y divide-arena-border/50">
              <ToggleRow
                id="ts-allow-match-invites"
                title={t("matches.allowInvites")}
                description={t("matches.allowInvitesHelp")}
                checked={value.allowMatchInvites}
                disabled={!canEdit}
                onCheckedChange={allowMatchInvites =>
                  onChange({ allowMatchInvites })
                }
              />
              <ToggleRow
                id="ts-accept-match-requests"
                title={t("matches.acceptRequests")}
                description={t("matches.acceptRequestsHelp")}
                checked={value.acceptMatchRequests}
                disabled={!canEdit}
                onCheckedChange={acceptMatchRequests =>
                  onChange({ acceptMatchRequests })
                }
              />
            </div>
          </div>
        </div>
      </section>

      {/* New Athletes Recruitment Discovery */}
      <section className="jb-card overflow-hidden">
        <div className="flex items-center gap-3 border-b border-arena-border bg-arena-surface-el/30 p-4">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-arena-control bg-arena-success/10 text-arena-success">
            <UserPlus size={18} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-arena-body font-bold text-arena-text">
              {t("athletes.title")}
            </h2>
            <p className="text-arena-meta text-arena-text-muted">
              {t("athletes.description")}
            </p>
          </div>
        </div>

        <div className="space-y-4 p-4">
          <div className="divide-y divide-arena-border/50">
            <ToggleRow
              id="ts-discover-athletes"
              title={t("athletes.discoverableAthletes")}
              description={t("athletes.discoverableAthletesHelp")}
              checked={value.discoverableForAthletes}
              disabled={!canEdit}
              onCheckedChange={discoverableForAthletes =>
                onChange({ discoverableForAthletes })
              }
            />
            <ToggleRow
              id="ts-accept-athlete-requests"
              title={t("athletes.acceptRequests")}
              description={t("athletes.acceptRequestsHelp")}
              checked={value.acceptAthleteRequests}
              disabled={!canEdit}
              onCheckedChange={acceptAthleteRequests =>
                onChange({ acceptAthleteRequests })
              }
            />
          </div>

          <RadiusSlider
            id="ts-athlete-radius"
            label={t("athletes.radiusLabel")}
            description={t("athletes.radiusHelp")}
            value={value.athleteSearchRadiusKm}
            presets={ATHLETE_RADIUS_PRESETS}
            disabled={!canEdit}
            onChange={athleteSearchRadiusKm =>
              onChange({ athleteSearchRadiusKm })
            }
          />
        </div>
      </section>

      {/* Compact status summary pill bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-arena-control border border-arena-border/70 bg-arena-surface/70 px-3.5 py-2.5 text-arena-label text-arena-text-sec">
        <Compass size={14} className="shrink-0 text-arena-primary" />
        <span className="font-semibold text-arena-text">
          {t("summary.label")}:
        </span>
        <span className="inline-flex items-center gap-1 rounded-arena-badge border border-arena-border bg-arena-surface-el px-2 py-0.5 font-medium">
          <Trophy size={11} className="text-arena-primary" aria-hidden="true" />
          {value.discoverableForMatches || value.discoverableForCompetitions
            ? t("summary.matchesActive", { km: value.matchSearchRadiusKm })
            : t("summary.matchesHidden")}
        </span>
        <span className="inline-flex items-center gap-1 rounded-arena-badge border border-arena-border bg-arena-surface-el px-2 py-0.5 font-medium">
          <UserPlus
            size={11}
            className="text-arena-success"
            aria-hidden="true"
          />
          {value.discoverableForAthletes
            ? t("summary.athletesActive", { km: value.athleteSearchRadiusKm })
            : t("summary.athletesHidden")}
        </span>
      </div>
    </div>
  );
}
