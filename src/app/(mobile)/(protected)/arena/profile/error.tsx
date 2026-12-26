"use client";
import { CloudOff } from "lucide-react";
import { useTranslations } from "next-intl";
export default function ProfileError({ reset }: { reset: () => void }) {
  const t = useTranslations();
  return (
    <div className="pf-empty min-h-[65dvh]" role="alert">
      <CloudOff size={48} />
      <h1>{t("profileV5.loadError")}</h1>
      <p>{t("profileV5.connection")}</p>
      <button className="press pf-button" type="button" onClick={reset}>
        {t("common.retry")}
      </button>
    </div>
  );
}
