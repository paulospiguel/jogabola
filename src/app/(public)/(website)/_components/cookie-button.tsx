"use client";
import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
export function CookieButton() {
  const t = useTranslations("legal.privacy.cookieSettings");
  return (
    <button
      className="site-cta press"
      type="button"
      onClick={() => window.dispatchEvent(new Event("jb:open-cookie-settings"))}
    >
      {t("button")}
      <ArrowUpRight aria-hidden size={18} />
    </button>
  );
}
