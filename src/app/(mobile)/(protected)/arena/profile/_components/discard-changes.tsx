"use client";
import { useTranslations } from "next-intl";
import { BottomSheet } from "@/components/arena/bottom-sheet";
export function DiscardChanges({
  onDiscard,
  onResume,
}: {
  onDiscard: () => void;
  onResume: () => void;
}) {
  const t = useTranslations("profileV5");
  return (
    <BottomSheet title={t("discardTitle")} onClose={onResume}>
      <div className="pf-confirm pf-stack pf-scroll">
        <p>{t("discardInfo")}</p>
        <button type="button" className="press pf-button" onClick={onResume}>
          {t("keepEditing")}
        </button>
        <button type="button" className="press pf-soft" onClick={onDiscard}>
          {t("discard")}
        </button>
      </div>
    </BottomSheet>
  );
}
