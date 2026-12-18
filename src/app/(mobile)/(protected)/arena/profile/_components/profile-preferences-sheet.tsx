"use client";

import { useTranslations } from "next-intl";
import { ArenaAppearance } from "@/components/arena/arena-appearance";
import { BottomSheet } from "@/components/arena/bottom-sheet";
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
      <div className="space-y-6 pb-4">
        <p className="text-xs text-arena-text-sec">
          {t("preferences.subtitle")}
        </p>
        <ArenaAppearance />
        <ProfileMenu
          onOpenSheet={sheet => {
            onClose();
            onOpenSubSheet(sheet);
          }}
        />
        <DangerZone pendingTransfer={pendingTransfer} />
      </div>
    </BottomSheet>
  );
}
