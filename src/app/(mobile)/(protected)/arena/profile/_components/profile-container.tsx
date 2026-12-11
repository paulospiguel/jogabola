"use client";

import { AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import {
  type AvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  loadAvatarConfig,
  saveAvatarConfig,
} from "@/components/avatar3d/avatar-config";
import { AvatarEditorSheet } from "@/components/avatar3d/avatar-editor-sheet";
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
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  // Avatar is stored per user in the browser for now; syncing it to the
  // account (so it follows the player across devices) is the next step.
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig | null>(null);

  useEffect(() => {
    setAvatarConfig(loadAvatarConfig(user.id));
  }, [user.id]);

  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-col gap-6 px-1 py-4 md:max-w-[1040px]">
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-8">
        <div className="md:sticky md:top-4">
          <ProfileAvatarPanel
            userId={user.id}
            name={user.name}
            image={user.image}
            verified={user.emailVerified}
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
          <ProfileMenu onOpenSheet={sheet => setActiveSheet(sheet)} />
          <DangerZone pendingTransfer={pendingTransfer} />
        </div>
      </div>

      <AnimatePresence>
        {activeSheet === "notifications" && (
          <ProfileNotificationsSheet onClose={() => setActiveSheet(null)} />
        )}
        {activeSheet === "avatar" && (
          <AvatarEditorSheet
            initial={avatarConfig ?? DEFAULT_AVATAR_CONFIG}
            onSave={config => {
              setAvatarConfig(config);
              saveAvatarConfig(user.id, config);
            }}
            onClose={() => setActiveSheet(null)}
          />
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
