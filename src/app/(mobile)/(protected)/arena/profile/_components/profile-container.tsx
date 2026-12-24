"use client";

import { AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ChevronRight,
  Gauge,
  Pencil,
  Settings,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { saveUserAvatarConfig } from "@/actions/profile.actions";
import { JbAvatar } from "@/components/arena/avatar";
import {
  type AvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  loadAvatarConfig,
  saveAvatarConfig,
} from "@/components/avatar3d/avatar-config";
import { AvatarEditorSheet } from "@/components/avatar3d/avatar-editor-sheet";
import { useToast } from "@/hooks/use-toast-custom";
import type { PreferredFoot } from "@/schemas/profile.schema";
import type { PendingTransfer } from "./danger-zone";
import { ProfileEditSheet } from "./profile-edit-sheet";
import { ProfileNotificationsSheet } from "./profile-notifications-sheet";
import { ProfilePreferencesSheet } from "./profile-preferences-sheet";
import { ProfileSecuritySheet } from "./profile-security-sheet";
import { ProfileTeams } from "./profile-teams";

type ActiveSheet =
  | "preferences"
  | "notifications"
  | "security"
  | "edit-profile"
  | "avatar"
  | null;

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
    avatarConfig?: AvatarConfig | null;
  };
  realTeams: Array<{
    id: number;
    name: string;
    slug: string;
    location: string | null;
    logoUrl: string | null;
    role: string;
    isAthlete: boolean;
    isOwnerOrStaff: boolean;
    memberCount: number;
  }>;
  passkeysCount: number;
  rating: { overall: number; primaryPosition: string } | null;
  pendingTransfer: PendingTransfer | null;
}

export function ProfileContainer({
  user,
  realTeams,
  passkeysCount,
  rating,
  pendingTransfer,
}: ProfileContainerProps) {
  const t = useTranslations("profilePage");
  const tNav = useTranslations("arenaNav");
  const tAvatar = useTranslations("avatar3d");
  const tPlayer = useTranslations("playerProfile");
  const tSquad = useTranslations("arenaSquad");
  const tSelf = useTranslations("arenaSelfAssessment");
  const format = useFormatter();
  const { toast } = useToast();

  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig | null>(
    user.avatarConfig ?? null,
  );

  useEffect(() => {
    const sheet = new URLSearchParams(window.location.search).get("sheet");
    if (
      sheet === "preferences" ||
      sheet === "notifications" ||
      sheet === "security" ||
      sheet === "edit-profile" ||
      sheet === "avatar"
    ) {
      setActiveSheet(sheet);
    }
  }, []);

  const handleCloseSheet = () => {
    setActiveSheet(null);
    if (window.location.search.includes("sheet=")) {
      window.history.replaceState(null, "", "/arena/profile");
    }
  };

  useEffect(() => {
    if (user.avatarConfig) {
      setAvatarConfig(user.avatarConfig);
      return;
    }
    setAvatarConfig(loadAvatarConfig(user.id));
  }, [user.avatarConfig, user.id]);

  const handleSaveAvatar = async (config: AvatarConfig) => {
    setAvatarConfig(config);
    saveAvatarConfig(user.id, config);
    const result = await saveUserAvatarConfig(config);
    if (result.success) {
      toast.success(tAvatar("saved"));
    } else {
      toast.error(tAvatar("saveError"));
    }
  };

  const positionLabel =
    rating?.primaryPosition &&
    ["GK", "DEF", "MID", "FWD"].includes(rating.primaryPosition)
      ? tSquad(`positions.${rating.primaryPosition}`)
      : null;
  const footLabel = user.preferredFoot
    ? tPlayer(`foot.${user.preferredFoot}`)
    : null;
  const metaParts = [
    user.shirtNumber != null ? `#${user.shirtNumber}` : null,
    positionLabel,
    footLabel,
  ].filter(Boolean);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 pb-24 lg:grid lg:max-w-5xl lg:grid-cols-2 lg:items-start lg:gap-x-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 lg:col-span-2">
        <h1 className="jb-title uppercase tracking-tight">{tNav("profile")}</h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSheet("edit-profile")}
            className="press inline-flex min-h-10 items-center rounded-full px-3 text-sm font-bold text-arena-text transition-colors hover:bg-arena-surface-el"
          >
            {t("profileCard.edit")}
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet("preferences")}
            aria-label={t("preferences.open")}
            title={t("preferences.open")}
            className="press flex size-10 items-center justify-center rounded-full border border-arena-border bg-arena-surface text-arena-text transition-colors hover:border-arena-primary hover:text-arena-primary"
          >
            <Settings size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* 1. Compact White Horizontal Identity Card */}
      <section className="flex items-center gap-4 rounded-2xl border border-arena-border bg-arena-surface p-4 shadow-xs">
        <div className="relative shrink-0">
          <JbAvatar
            id={user.id}
            name={user.name || user.email}
            image={user.image}
            size={64}
            verified={user.emailVerified}
          />
          <button
            type="button"
            onClick={() => setActiveSheet("avatar")}
            aria-label={t("identity.editPhoto")}
            title={t("identity.editPhoto")}
            className="press absolute -right-2 -top-2 flex size-9 items-center justify-center rounded-full border border-arena-border bg-arena-surface text-arena-text shadow-xs transition-colors hover:border-arena-primary hover:text-arena-primary"
          >
            <Pencil size={12} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="truncate text-lg font-bold leading-tight text-arena-text">
            {user.name || t("fallbacks.player")}
          </h2>
          <p className="truncate text-xs font-medium text-arena-text-sec">
            {metaParts.length > 0 ? metaParts.join(" · ") : user.email}
          </p>
          {user.emailVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-arena-primary/12 px-2.5 py-0.5 text-[11px] font-bold text-arena-primary">
              <ShieldCheck size={12} strokeWidth={2.2} aria-hidden="true" />
              <span>{t("profileCard.verified")}</span>
            </span>
          )}
        </div>
      </section>

      {/* 2. Midnight Editorial Public Credential Card */}
      <section className="space-y-3 rounded-2xl bg-arena-text p-4 text-arena-bg shadow-sm dark:bg-arena-surface-el dark:text-arena-text">
        <p className="text-[11px] font-bold uppercase tracking-wider opacity-75">
          {t("publicBanner.eyebrow")}
        </p>
        <div className="space-y-1">
          <h2 className="jb-font-esports text-xl font-bold uppercase leading-tight tracking-tight">
            {t("publicBanner.title")}
          </h2>
          <p className="text-xs leading-relaxed opacity-85">
            {t("publicBanner.subtitle")}
          </p>
        </div>
        <Link
          href="/arena/profile/public"
          className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-arena-primary px-4 text-sm font-bold text-arena-on-primary transition-opacity hover:opacity-95"
        >
          <span>{t("publicBanner.cta")}</span>
          <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
        </Link>
      </section>

      {/* 3. Compact Self-Assessment Card */}
      <Link
        href="/arena/profile/self-assessment"
        className="press flex items-center justify-between gap-3 rounded-2xl border border-arena-border bg-arena-surface px-4 py-3.5 shadow-xs transition-colors hover:border-arena-primary/50"
      >
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-bold text-arena-text">
            {tSelf("card.title")}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-arena-text-sec">
            {rating ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-md bg-arena-surface-el px-2 py-0.5 font-bold text-arena-text">
                  <Gauge size={12} strokeWidth={2.2} aria-hidden="true" />
                  {format.number(rating.overall, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{" "}
                  OVR
                </span>
                <span>· {t("selfAssessment.updateAttributes")}</span>
              </>
            ) : (
              <span>{tSelf("card.emptySub")}</span>
            )}
          </div>
        </div>
        <ChevronRight
          size={17}
          strokeWidth={2}
          className="shrink-0 text-arena-text-muted"
          aria-hidden="true"
        />
      </Link>

      {/* 4. My Teams */}
      <div className="lg:col-start-2 lg:row-span-3 lg:row-start-2">
        <ProfileTeams teams={realTeams} />
      </div>

      <AnimatePresence>
        {activeSheet === "preferences" && (
          <ProfilePreferencesSheet
            pendingTransfer={pendingTransfer}
            onOpenSubSheet={sheet => setActiveSheet(sheet)}
            onClose={handleCloseSheet}
          />
        )}
        {activeSheet === "notifications" && (
          <ProfileNotificationsSheet onClose={handleCloseSheet} />
        )}
        {activeSheet === "avatar" && (
          <AvatarEditorSheet
            initial={avatarConfig ?? DEFAULT_AVATAR_CONFIG}
            playerName={user.name}
            shirtNumber={user.shirtNumber ?? null}
            onSave={handleSaveAvatar}
            onClose={handleCloseSheet}
          />
        )}
        {activeSheet === "edit-profile" && (
          <ProfileEditSheet user={user} onClose={handleCloseSheet} />
        )}
        {activeSheet === "security" && (
          <ProfileSecuritySheet
            passkeysCount={passkeysCount}
            onClose={handleCloseSheet}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
