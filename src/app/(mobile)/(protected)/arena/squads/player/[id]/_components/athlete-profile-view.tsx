"use client";

import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence } from "framer-motion";
import { Calendar, Sparkles } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { saveUserAvatarConfig } from "@/actions/profile.actions";
import type { AthleteProfile } from "@/actions/teams.actions";
import { EsportsBreadcrumb } from "@/components/arena/esports-breadcrumb";
import {
  NationalityFlag,
  resolveCountryCode,
} from "@/components/arena/nationality-flag";
import { PlayerAvatar360 } from "@/components/arena/player-avatar-360/player-avatar-360";
import { PlayerCredential } from "@/components/arena/player-credential";
import { ArenaStatTile } from "@/components/arena/stat-tile";
import {
  PendingVerificationBadge,
  StaffBadge,
  VerifiedBadge,
} from "@/components/arena/verified-badge";
import {
  type AvatarConfig,
  defaultAvatarConfigFromSeed,
  loadAvatarConfig,
  saveAvatarConfig,
} from "@/components/avatar3d/avatar-config";
import { AvatarEditorSheet } from "@/components/avatar3d/avatar-editor-sheet";
import { JbIcon } from "@/components/icons/jb/jb-icon";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { useToast } from "@/hooks/use-toast-custom";
import { calculateAgeFromBirthDate } from "@/lib/profile-details";
import type { StaffAction as StaffActionType } from "@/lib/staff-ui";
import { AthleteHistoryRow } from "./athlete-history-row";
import { AttributeList } from "./attribute-list";
import type { RadarItem } from "./attribute-radar";
import { PresenceCard } from "./presence-card";
import { RemoveFromRosterDialog } from "./remove-from-roster-dialog";
import {
  credentialScores,
  POSITION_ICON,
  RADAR_SKILLS,
  SKILL_ICON,
} from "./skill-meta";
import { StaffAction } from "./staff-action";

interface HistoryEntry {
  id: number;
  title: string;
  startsAt: string | Date;
  status: string;
}

export interface AthleteProfileViewProps {
  athlete: AthleteProfile;
  team?: { name: string; logoUrl?: string | null };
  history: HistoryEntry[];
  isSelf: boolean;
  activeTeamId: number | null;
  staffAction: StaffActionType | null;
  showRemove: boolean;
  onRemoved: () => void;
}

export function AthleteProfileView({
  athlete,
  team,
  history,
  isSelf,
  activeTeamId,
  staffAction,
  showRemove,
  onRemoved,
}: AthleteProfileViewProps) {
  const t = useTranslations();
  const tr = (key: string, values?: Record<string, string | number>) =>
    t(`arenaAthleteProfile.${key}`, values);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [editingAvatar, setEditingAvatar] = useState(false);
  const [playerView, setPlayerView] = useState<"card" | "3d">("card");
  const [localAvatarConfig, setLocalAvatarConfig] =
    useState<AvatarConfig | null>(athlete.avatarConfig ?? null);
  const staffTitle = athlete.staffTitle ?? null;

  useEffect(() => {
    if (athlete.avatarConfig) {
      setLocalAvatarConfig(athlete.avatarConfig);
      return;
    }
    if (isSelf) {
      const cached = loadAvatarConfig(athlete.id.toString());
      if (cached) {
        setLocalAvatarConfig(cached);
        return;
      }
    }
    setLocalAvatarConfig(null);
  }, [athlete.avatarConfig, athlete.id, isSelf]);

  const handleSaveAvatar = async (config: AvatarConfig) => {
    setLocalAvatarConfig(config);
    saveAvatarConfig(athlete.id.toString(), config);
    const result = await saveUserAvatarConfig(config);
    if (result.success) {
      toast.success(t("avatar3d.saved"));
      queryClient.invalidateQueries({ queryKey: ["athlete-profile"] });
    } else {
      toast.error(t("avatar3d.saveError"));
    }
  };

  const skills = athlete.skills;
  const skillLabel = (key: string) =>
    t(`arenaSelfAssessment.skills.${key}.label`);

  const radarItems: RadarItem[] = skills
    ? RADAR_SKILLS.map(key => ({
        key,
        label: skillLabel(key),
        value: skills[key],
        icon: SKILL_ICON[key],
      }))
    : [];

  const listItems: RadarItem[] =
    skills && typeof skills.goalkeeping === "number"
      ? [
          ...radarItems,
          {
            key: "goalkeeping",
            label: skillLabel("goalkeeping"),
            value: skills.goalkeeping,
            icon: SKILL_ICON.goalkeeping,
          },
        ]
      : radarItems;

  // Derive top trait tags from real skill ratings (Image 2 lime-tinted trait chips)
  const topTraits = [...listItems]
    .filter(item => item.value >= 6)
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const positionKey = athlete.position ?? null;
  const positionLabel = positionKey
    ? t.has(`arenaSelfAssessment.positions.${positionKey}.label`)
      ? t(`arenaSelfAssessment.positions.${positionKey}.label`)
      : positionKey
    : null;
  const isGoalkeeper = positionKey === "GK";
  const memberSince = athlete.createdAt
    ? new Date(athlete.createdAt).toLocaleDateString(undefined, {
        month: "short",
        year: "numeric",
      })
    : null;
  const age = calculateAgeFromBirthDate(athlete.birthDate);

  const viewerLabels = {
    front: tr("viewer.front"),
    side: tr("viewer.side"),
    back: tr("viewer.back"),
    hint: tr("viewer.hint"),
    viewer: tr("viewer.label", { name: athlete.name }),
    unavailable: tr("viewer.unavailable"),
    customize: isSelf ? tr("viewer.customize") : undefined,
  };

  // Presence metrics for the highlighted 6-card esports strip
  const totalMatches = history.length;
  const confirmedMatches = history.filter(
    h => h.status === ATTENDANCE_STATUS.CONFIRMED,
  ).length;
  const attendanceRate =
    totalMatches > 0
      ? Math.round((confirmedMatches / totalMatches) * 100)
      : null;

  const roleBadgeLabel = athlete.isTeamOwner
    ? t("teamStaff.owner")
    : staffTitle
      ? t(`teamStaff.titles.${staffTitle}`)
      : null;

  return (
    <div className="jb-page">
      <div className="jb-page-inner space-y-6 pb-16">
        {/* ── Angled Esports Breadcrumb Bar (Image 2 top nav) ── */}
        <EsportsBreadcrumb
          backHref="/arena/squads"
          segments={[
            { label: tr("breadcrumb.arena"), href: "/arena" },
            { label: tr("breadcrumb.squad"), href: "/arena/squads" },
            { label: athlete.name },
          ]}
        />

        {!athlete.isVerified && (
          <div className="rounded-[14px] border border-arena-warning/30 bg-arena-warning/10 px-4 py-3">
            <p className="text-[13px] font-bold text-arena-warning">
              {tr("notValidated")}
            </p>
            <p className="mt-0.5 text-[12px] text-arena-warning/80">
              {tr("notValidatedDesc")}
            </p>
          </div>
        )}

        <section className="rounded-[22px] border border-arena-border bg-arena-surface p-3 sm:p-6">
          <div className="grid items-center gap-6 lg:grid-cols-[minmax(280px,384px)_minmax(240px,1fr)] lg:items-start xl:gap-8">
            <div className="mx-auto w-full max-w-[24rem] min-w-0">
              <fieldset
                className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-arena-border bg-arena-surface-el p-1"
                aria-label={tr("view.label")}
              >
                {(["card", "3d"] as const).map(view => (
                  <button
                    key={view}
                    type="button"
                    aria-pressed={playerView === view}
                    onClick={() => setPlayerView(view)}
                    className={`press min-h-11 rounded-lg px-3 text-sm font-bold transition-colors ${playerView === view ? "bg-arena-primary text-arena-bg" : "text-arena-text-sec hover:text-arena-text"}`}
                  >
                    {tr(`view.${view}`)}
                  </button>
                ))}
              </fieldset>
              {playerView === "card" ? (
                <PlayerCredential
                  key={athlete.id}
                  player={{
                    name: athlete.name,
                    team: team?.name,
                    teamLogo: team?.logoUrl,
                    image: athlete.image,
                    avatarConfig: localAvatarConfig,
                    number: athlete.shirtNumber,
                    nationality: athlete.nationality,
                    position: positionLabel,
                    ...credentialScores(athlete.selfRating, skills),
                    games: athlete.games,
                    goals: athlete.goals,
                    assists: athlete.assists,
                    streak: athlete.streak,
                  }}
                />
              ) : (
                <PlayerAvatar360
                  seed={athlete.id.toString()}
                  name={athlete.name}
                  goalkeeper={isGoalkeeper}
                  shirtNumber={athlete.shirtNumber ?? null}
                  avatarConfig={localAvatarConfig}
                  labels={viewerLabels}
                  onCustomize={
                    isSelf ? () => setEditingAvatar(true) : undefined
                  }
                  className="aspect-[4/5] w-full border-arena-border/70 bg-arena-bg/40"
                />
              )}
            </div>

            {/* Center: Identity, Status Pill, Trait Tags & Action Button */}
            <div className="flex min-w-0 flex-col gap-4">
              {/* Top status pill (like "Buff" in Image 2) */}
              <div className="flex flex-wrap items-center gap-2">
                {athlete.isVerified ? (
                  <VerifiedBadge verified size="md" showLabel />
                ) : (
                  <PendingVerificationBadge
                    size="md"
                    label={tr("pendingValidation")}
                  />
                )}
                {roleBadgeLabel && (
                  <StaffBadge size="md" label={roleBadgeLabel} />
                )}
              </div>

              {/* Category | Role | Nationality line (like "COMMON | Support") */}
              <div className="flex flex-wrap items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.12em]">
                {positionKey && (
                  <span className="jb-font-esports inline-flex items-center gap-1.5 text-arena-info">
                    <JbIcon
                      name={POSITION_ICON[positionKey] ?? "ball"}
                      size={14}
                    />
                    {positionLabel}
                  </span>
                )}
                {positionKey && <span className="text-arena-border">|</span>}
                <span className="jb-font-esports inline-flex items-center gap-1.5 text-arena-text-sec">
                  <NationalityFlag
                    nationality={athlete.nationality}
                    size={16}
                  />
                  {resolveCountryCode(athlete.nationality)?.toUpperCase() ??
                    "—"}
                </span>
              </div>

              {/* Giant Bold-Italic Player Name (like "The Shadow") */}
              <div>
                <h1 className="jb-font-esports break-words text-[34px] font-black italic leading-[1.02] tracking-tight text-arena-text sm:text-[42px]">
                  {athlete.name}
                </h1>
                {memberSince && (
                  <p className="mt-1.5 text-[13px] font-semibold italic text-arena-text-sec">
                    {tr("identity.memberSince", { date: memberSince })}
                  </p>
                )}
                {athlete.bio && (
                  <p className="mt-2.5 max-w-prose text-[13px] leading-relaxed text-arena-text-sec">
                    {athlete.bio}
                  </p>
                )}
              </div>

              {(age !== null ||
                athlete.preferredFoot ||
                athlete.shirtNumber != null) && (
                <div className="flex flex-wrap gap-2">
                  {age !== null && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-arena-border/80 bg-arena-surface-el/75 px-2.5 py-1 text-[11px] font-semibold text-arena-text-sec">
                      <span className="text-arena-text-muted">
                        {tr("info.age")}:
                      </span>
                      <span className="font-bold text-arena-text">
                        {tr("info.ageValue", { age })}
                      </span>
                    </span>
                  )}
                  {athlete.preferredFoot && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-arena-border/80 bg-arena-surface-el/75 px-2.5 py-1 text-[11px] font-semibold text-arena-text-sec">
                      <span className="text-arena-text-muted">
                        {tr("info.foot")}:
                      </span>
                      <span className="font-bold text-arena-text">
                        {tr(`info.feet.${athlete.preferredFoot}`)}
                      </span>
                    </span>
                  )}
                  {athlete.shirtNumber != null && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-arena-border/80 bg-arena-surface-el/75 px-2.5 py-1 text-[11px] font-semibold text-arena-text-sec">
                      <span className="text-arena-text-muted">
                        {tr("info.shirt")}:
                      </span>
                      <span className="jb-mono font-bold text-arena-primary">
                        #{athlete.shirtNumber}
                      </span>
                    </span>
                  )}
                </div>
              )}

              {/* Overall OVR Emblem Row (like "Salary $8,390") */}
              {athlete.selfRating != null && (
                <div className="flex items-center gap-2.5">
                  <span className="flex size-7 items-center justify-center rounded-full border border-arena-highlight/45 bg-arena-highlight/18 text-arena-highlight">
                    <JbIcon name="trophy" size={14} />
                  </span>
                  <span className="jb-stat-value text-[20px] text-arena-text">
                    {tr("identity.overall")}{" "}
                    <span className="text-arena-primary">
                      {Math.round(athlete.selfRating * 10)}
                    </span>
                  </span>
                </div>
              )}

              {/* Compact Lime-Tinted Trait Tags (Image 2 "Clutcher / Tracker / Leader") */}
              {topTraits.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {topTraits.map(trait => (
                    <span
                      key={trait.key}
                      className="jb-font-esports inline-flex items-center gap-1 rounded-[7px] border border-arena-primary/25 bg-arena-primary/12 px-2.5 py-1 text-[11px] font-bold tracking-wide text-arena-primary"
                    >
                      {trait.label}
                      <span className="text-arena-primary/70">
                        {trait.value}
                      </span>
                    </span>
                  ))}
                </div>
              )}

              {/* Sleek Full-Width Action Bar */}
              <div className="mt-1 flex flex-col gap-2">
                {isSelf && (
                  <Link
                    href="/arena/profile/self-assessment"
                    className="press jb-font-esports inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-arena-border bg-arena-surface-el/85 px-4 text-xs font-extrabold uppercase tracking-wider text-arena-text transition-colors hover:border-arena-primary/45 hover:bg-arena-primary/12 hover:text-arena-primary"
                  >
                    <Sparkles size={14} strokeWidth={2.2} />
                    {tr("attributes.cta")}
                  </Link>
                )}
                {staffAction && activeTeamId && (
                  <StaffAction
                    action={staffAction}
                    teamId={activeTeamId}
                    userId={athlete.id.toString()}
                    name={athlete.name}
                  />
                )}
              </div>
            </div>
          </div>

          {/* ── Bottom 6-Card Esports Metric Strip ── */}
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <ArenaStatTile
              variant="esports"
              jbIcon="trophy"
              tone="highlight"
              value={
                athlete.selfRating != null
                  ? Math.round(athlete.selfRating * 10)
                  : (athlete.rating ?? "—")
              }
              label={tr("identity.overall")}
            />
            <ArenaStatTile
              variant="esports"
              jbIcon="pitch"
              tone="info"
              value={athlete.games ?? "—"}
              label={tr("stats.matches")}
            />
            <ArenaStatTile
              variant="esports"
              jbIcon="pace"
              highlighted
              value={attendanceRate == null ? "—" : `${attendanceRate}%`}
              label={tr("presence.rate")}
            />
            <ArenaStatTile
              variant="esports"
              jbIcon="ball"
              tone="primary"
              value={athlete.goals ?? "—"}
              label={tr("stats.goals")}
            />
            <ArenaStatTile
              variant="esports"
              jbIcon="assist"
              tone="info"
              value={athlete.assists ?? "—"}
              label={tr("stats.assists")}
            />
            <ArenaStatTile
              variant="esports"
              jbIcon={
                positionKey ? (POSITION_ICON[positionKey] ?? "shirt") : "shirt"
              }
              tone="neutral"
              value={positionKey ?? "—"}
              label={tr("info.role")}
            />
          </div>
        </section>

        {/* ── Detailed Breakdown & History Grid ── */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left: Detailed Attributes + Presence Card */}
          <div className="space-y-6">
            {!skills && (
              <div className="jb-card p-5 text-center">
                <h2 className="font-display text-lg font-bold">
                  {tr("attributes.emptyTitle")}
                </h2>
                <p className="text-sm text-arena-text-muted">
                  {isSelf
                    ? tr("attributes.emptyOwn")
                    : tr("attributes.emptyOther")}
                </p>
              </div>
            )}
            {skills && (
              <section aria-labelledby="attr-detail-title">
                <div className="mb-2.5 flex items-baseline justify-between gap-3">
                  <h2 id="attr-detail-title" className="jb-kicker">
                    {tr("attributes.title")}
                  </h2>
                  <span className="text-[11px] font-semibold text-arena-text-muted">
                    {tr("attributes.selfAssessed")}
                  </span>
                </div>
                <div className="jb-card p-5">
                  <AttributeList items={listItems} />
                </div>
              </section>
            )}

            <section aria-labelledby="presence-title">
              <h2 id="presence-title" className="jb-kicker mb-2.5">
                {tr("presence.title")}
              </h2>
              <PresenceCard history={history} />
            </section>
          </div>

          {/* Right: Activity History & Roster Removal */}
          <div className="space-y-6">
            <section aria-labelledby="history-title">
              <h2 id="history-title" className="jb-kicker mb-2.5">
                {tr("history.title")}
              </h2>

              {history.length > 0 ? (
                <div className="space-y-2">
                  {history.map((item, i) => (
                    <AthleteHistoryRow
                      key={`${item.id}-${i}`}
                      item={item}
                      index={i}
                    />
                  ))}
                </div>
              ) : (
                <div className="jb-card flex flex-col items-center gap-2 py-12 text-center">
                  <Calendar
                    size={28}
                    className="text-arena-text-muted opacity-35"
                    strokeWidth={1.5}
                  />
                  <span className="text-sm font-medium text-arena-text-muted">
                    {tr("history.empty")}
                  </span>
                </div>
              )}
            </section>

            {showRemove && (
              <RemoveFromRosterDialog
                activeTeamId={activeTeamId}
                playerId={athlete.id.toString()}
                playerName={athlete.name}
                onRemoved={onRemoved}
                t={tr}
              />
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isSelf && editingAvatar && (
          <AvatarEditorSheet
            initial={
              localAvatarConfig ??
              defaultAvatarConfigFromSeed(athlete.id.toString())
            }
            playerName={athlete.name}
            shirtNumber={athlete.shirtNumber ?? null}
            goalkeeper={isGoalkeeper}
            onSave={handleSaveAvatar}
            onClose={() => setEditingAvatar(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
