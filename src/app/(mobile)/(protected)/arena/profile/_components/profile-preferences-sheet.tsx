"use client";

import { useTranslations } from "next-intl";
import { ArenaAppearance } from "@/components/arena/arena-appearance";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { AccountExportButton } from "./account-export-button";
import { DangerZone, type PendingTransfer } from "./danger-zone";
import { ProfileMenu } from "./profile-menu";

interface ProfilePreferencesSheetProps {
  pendingTransfer: PendingTransfer | null;
  onOpenSubSheet: (
    sheet: "notifications" | "security" | "edit-profile",
  ) => void;
  onClose: () => void;
}

export function ProfilePreferencesSheet({
  pendingTransfer,
  onOpenSubSheet,
  onClose,
}: ProfilePreferencesSheetProps) {
  const t = useTranslations("profilePage");

  return (
    <BottomSheet title={t("preferences.title")} onClose={onClose}>
      <div className="pf-prefs pf-scroll">
        <ArenaAppearance />
        <ProfileMenu
          onOpenSheet={sheet => {
            onClose();
            onOpenSubSheet(sheet);
          }}
        />
        <AccountExportButton />
        <DangerZone pendingTransfer={pendingTransfer} />
      </div>
    </BottomSheet>
  );
}
