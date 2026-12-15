"use client";

import { AnimatePresence } from "framer-motion";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { saveUserAvatarConfig } from "@/actions/profile.actions";
import { ArenaAppearance } from "@/components/arena/arena-appearance";
import {
  type AvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  loadAvatarConfig,
  saveAvatarConfig,
} from "@/components/avatar3d/avatar-config";
import { AvatarEditorSheet } from "@/components/avatar3d/avatar-editor-sheet";
import { useToast } from "@/hooks/use-toast-custom";
import type { PreferredFoot } from "@/schemas/profile.schema";
import { DangerZone, type PendingTransfer } from "./danger-zone";
import { ProfileEditSheet } from "./profile-edit-sheet";
import { ProfileAvatarPanel, ProfileIdentity } from "./profile-header";
import { ProfileMenu } from "./profile-menu";
import { ProfileNotificationsSheet } from "./profile-notifications-sheet";
import { ProfilePublicCard } from "./profile-public-card";
import { ProfileSecuritySheet } from "./profile-security-sheet";
import { ProfileSelfAssessmentCard } from "./profile-self-assessment-card";
import { ProfileTeams } from "./profile-teams";

type ActiveSheet =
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
  const tAvatar = useTranslations("avatar3d");
  const { toast } = useToast();
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig | null>(
    user.avatarConfig ?? null,
  );

  useEffect(() => {
    const sheet = new URLSearchParams(window.location.search).get("sheet");
    if (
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

  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-col gap-6 px-1 py-4 md:max-w-[1040px]">
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-8">
        <div className="md:sticky md:top-4">
          <ProfileAvatarPanel
            userId={user.id}
            name={user.name}
            image={user.image}
            verified={user.emailVerified}
            shirtNumber={user.shirtNumber ?? null}
            avatarConfig={avatarConfig}
            onEditAvatar={() => setActiveSheet("avatar")}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <ProfileIdentity
            name={user.name}
            email={user.email}
            verified={user.emailVerified}
          />
          <ProfilePublicCard />
          <ProfileSelfAssessmentCard rating={rating} />
          <ProfileTeams teams={realTeams} />
          <ArenaAppearance />
          <ProfileMenu onOpenSheet={sheet => setActiveSheet(sheet)} />
          <DangerZone pendingTransfer={pendingTransfer} />
        </div>
      </div>

      <AnimatePresence>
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
