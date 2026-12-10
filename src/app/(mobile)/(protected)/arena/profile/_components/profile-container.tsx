"use client";

import { AnimatePresence } from "framer-motion";
import {
  Activity,
  Bell,
  ChevronRight,
  KeyRound,
  Settings2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { updateUserSettings } from "@/actions/settings.actions";
import { ArenaStatTile } from "@/components/arena/stat-tile";
import { JbIcon } from "@/components/icons/jb/jb-icon";
import { cn } from "@/lib/utils";
import type { PreferredFoot } from "@/schemas/profile.schema";
import { DangerZone, type PendingTransfer } from "./danger-zone";
import { ProfileEditSheet } from "./profile-edit-sheet";
import { ProfileHeader } from "./profile-header";
import { ProfileMenu } from "./profile-menu";
import { ProfileNotificationsSheet } from "./profile-notifications-sheet";
import { ProfilePublicCard } from "./profile-public-card";
import { ProfileSecuritySheet } from "./profile-security-sheet";
import { ProfileTeams } from "./profile-teams";

type ActiveSheet = "notifications" | "security" | "edit-profile" | null;
type ProfileDeckTab = "teams" | "security";

interface ProfileContainerProps {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    emailVerified: boolean;
    phone?: string;
    bio?: string | null;
    nationality?: string | null;
    birthDate?: string | null;
    preferredFoot?: PreferredFoot | null;
    shirtNumber?: number | null;
  };
  realTeams: Array<{
    id: number;
    name: string;
    slug: string;
    location: string | null;
    role: string;
    isAthlete: boolean;
    isOwnerOrStaff: boolean;
    memberCount: number;
  }>;
  passkeysCount: number;
  rating: { overall: number; primaryPosition: string } | null;
  initialNotificationsEnabled: boolean;
  pendingTransfer: PendingTransfer | null;
}

export function ProfileContainer({
  user,
  realTeams,
  passkeysCount,
  rating,
  initialNotificationsEnabled,
  pendingTransfer,
}: ProfileContainerProps) {
  const t = useTranslations("profilePage");
  const tSelf = useTranslations("arenaSelfAssessment");
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [activeTab, setActiveTab] = useState<ProfileDeckTab>("teams");
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    initialNotificationsEnabled,
  );
  const [isPending, startTransition] = useTransition();

  const totalAthletes = realTeams.reduce(
    (sum, team) => sum + team.memberCount,
    0,
  );

  const handleToggleNotifications = (next: boolean) => {
    if (next === notificationsEnabled) return;
    setNotificationsEnabled(next);
    startTransition(async () => {
      const result = await updateUserSettings({ notificationsEnabled: next });
      if (!result.success) {
        setNotificationsEnabled(!next);
      }
    });
  };

  return (
    <div className="flex flex-col gap-5 pb-16">
      <ProfilePublicCard />

      {/* ── Top 3-column Esports Command Row (Image 1 top deck) ── */}
      <div className="grid gap-4 lg:grid-cols-[minmax(280px,1.05fr)_minmax(300px,1.45fr)_minmax(210px,0.75fr)]">
        {/* Left: User Identity Card */}
        <ProfileHeader
          userId={user.id}
          name={user.name}
          email={user.email}
          image={user.image}
          emailVerified={user.emailVerified}
          onEditProfile={() => setActiveSheet("edit-profile")}
          onOpenSecurity={() => setActiveSheet("security")}
        />

        {/* Middle: Self-Assessment / Athlete Card Control */}
        <div className="jb-card flex flex-col justify-between gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-arena-text">
              <JbIcon name="tactics" size={16} className="text-arena-primary" />
              <span className="jb-font-esports text-[13px] font-bold tracking-wide">
                {tSelf("card.title")}
              </span>
            </div>
            <Link
              href="/arena/profile/self-assessment"
              className="rounded-lg border border-arena-border bg-arena-surface-el/80 px-2.5 py-1 text-[11px] font-semibold text-arena-text-sec transition-colors hover:border-arena-primary/35 hover:text-arena-primary"
            >
              {rating ? t("actions.save").split(" ")[0] : tSelf("card.title")}
            </Link>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-arena-border/80 bg-arena-bg/75 px-3.5 py-2.5">
              <Sparkles
                size={16}
                className="shrink-0 text-arena-primary"
                strokeWidth={2}
              />
              <div className="min-w-0 flex-1">
                {rating ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="jb-stat-value text-[17px] text-arena-primary">
                        OVR {rating.overall.toFixed(1)}
                      </span>
                      <span className="rounded-[5px] border border-arena-info/30 bg-arena-info/12 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-arena-info">
                        {rating.primaryPosition}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-arena-text-muted">
                      {tSelf("card.ratedSub", {
                        position: tSelf(
                          `positions.${rating.primaryPosition}.label`,
                        ),
                      })}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="truncate text-[13px] font-bold text-arena-text">
                      {tSelf("card.emptyTitle")}
                    </p>
                    <p className="truncate text-[11px] text-arena-text-muted">
                      {tSelf("card.emptySub")}
                    </p>
                  </>
                )}
              </div>
            </div>

            <Link
              href="/arena/profile/self-assessment"
              className="press jb-font-esports inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-arena-primary/15 border border-arena-primary/40 px-4 text-xs font-extrabold uppercase tracking-wide text-arena-primary transition-colors hover:bg-arena-primary hover:text-arena-bg"
            >
              <span>{rating ? t("tabs.overview") : tSelf("card.title")}</span>
              <ChevronRight size={14} strokeWidth={2.5} />
            </Link>
          </div>
        </div>

        {/* Right: Push Notifications Segmented Control (Image 1 Push On/Off card) */}
        <div className="jb-card flex flex-col justify-between gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-arena-text">
              <Bell
                size={15}
                className="text-arena-primary"
                strokeWidth={2.2}
              />
              <span className="jb-font-esports text-[13px] font-bold tracking-wide">
                {t("pushCard.title")}
              </span>
            </div>
            <Link
              href="/arena/settings"
              className="inline-flex items-center gap-1 rounded-lg border border-arena-border bg-arena-surface-el/80 px-2 py-1 text-[10px] font-semibold text-arena-text-sec transition-colors hover:border-arena-primary/35 hover:text-arena-primary"
            >
              <Settings2 size={11} />
              {t("pushCard.settingsLink")}
            </Link>
          </div>

          <fieldset
            aria-label={t("pushCard.title")}
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-arena-border bg-arena-bg/80 p-1"
          >
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleToggleNotifications(true)}
              aria-pressed={notificationsEnabled}
              className={cn(
                "press jb-font-esports h-9 rounded-lg text-xs font-extrabold tracking-wide transition-all",
                notificationsEnabled
                  ? "bg-arena-primary text-arena-bg shadow-[0_0_16px_rgba(124,255,79,0.28)]"
                  : "text-arena-text-muted hover:text-arena-text",
              )}
            >
              {t("pushCard.on")}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleToggleNotifications(false)}
              aria-pressed={!notificationsEnabled}
              className={cn(
                "press jb-font-esports h-9 rounded-lg text-xs font-extrabold tracking-wide transition-all",
                !notificationsEnabled
                  ? "bg-arena-surface-el text-arena-text border border-arena-border"
                  : "text-arena-text-muted hover:text-arena-text",
              )}
            >
              {t("pushCard.off")}
            </button>
          </fieldset>
        </div>
      </div>

      {/* ── Middle 6-Tile Stats Strip (Image 1 Statistics Row) ── */}
      <section className="jb-card p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-[200px_1fr] lg:items-center">
          <div className="flex items-start gap-3 lg:flex-col lg:gap-2">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-arena-primary/30 bg-arena-primary/12 text-arena-primary">
              <Activity size={19} strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="jb-font-esports text-[17px] font-extrabold italic leading-tight text-arena-text">
                {t("statsSection.title")}
              </h2>
              <p className="mt-1 text-[12px] leading-relaxed text-arena-text-muted">
                {t("statsSection.subtitle")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
            <ArenaStatTile
              variant="emblem"
              jbIcon="squad"
              tone="primary"
              value={realTeams.length}
              label={t("statsSection.teams")}
            />
            <ArenaStatTile
              variant="emblem"
              jbIcon="shirt"
              tone="info"
              value={totalAthletes}
              label={t("statsSection.athletes")}
            />
            <ArenaStatTile
              variant="emblem"
              jbIcon="trophy"
              tone="primary"
              highlighted={rating !== null}
              value={rating ? rating.overall.toFixed(1) : "—"}
              label={t("statsSection.overall")}
            />
            <ArenaStatTile
              variant="emblem"
              jbIcon="pitch"
              tone="highlight"
              value={rating ? rating.primaryPosition : "—"}
              label={t("statsSection.position")}
            />
            <ArenaStatTile
              variant="emblem"
              icon={KeyRound}
              tone="success"
              value={passkeysCount}
              label={t("statsSection.passkeys")}
            />
            <ArenaStatTile
              variant="emblem"
              icon={ShieldCheck}
              tone={user.emailVerified ? "success" : "warning"}
              value={
                user.emailVerified
                  ? t("status.verified")
                  : t("status.unverified")
              }
              label={t("statsSection.account")}
            />
          </div>
        </div>
      </section>

      {/* ── Lower Tabbed Deck (Image 1 Inventory/Content Panel) ── */}
      <section className="jb-esports-panel">
        <div
          role="tablist"
          className="flex items-center justify-center gap-2 overflow-x-auto border-b border-dashed border-arena-border/80 px-4 pt-2 scrollbar-none"
        >
          {(
            [
              { id: "teams", label: t("tabs.teams") },
              { id: "security", label: t("tabs.security") },
            ] as const
          ).map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                data-active={active}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "jb-tab-underline px-5 py-3.5 text-[13px] tracking-wide whitespace-nowrap",
                  active
                    ? "text-arena-text"
                    : "text-arena-text-muted hover:text-arena-text-sec",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-4 sm:p-6">
          {activeTab === "teams" ? (
            <ProfileTeams teams={realTeams} />
          ) : (
            <div className="space-y-6">
              <ProfileMenu onOpenSheet={sheet => setActiveSheet(sheet)} />
              <DangerZone pendingTransfer={pendingTransfer} />
            </div>
          )}
        </div>
      </section>

      <AnimatePresence>
        {activeSheet === "notifications" && (
          <ProfileNotificationsSheet onClose={() => setActiveSheet(null)} />
        )}
        {activeSheet === "edit-profile" && (
          <ProfileEditSheet user={user} onClose={() => setActiveSheet(null)} />
        )}
        {activeSheet === "security" && (
          <ProfileSecuritySheet
            passkeysCount={passkeysCount}
            onClose={() => setActiveSheet(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
