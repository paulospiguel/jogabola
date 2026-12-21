"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  ANALYTICS_CONSENT_CHANGE_EVENT,
  CONSENT_SETTINGS_COOKIE,
  CONSENT_VERSION,
  createConsentRecord,
  parseConsentRecord,
} from "@/lib/consent";

export default function CookieConsent() {
  const t = useTranslations("cookieConsent");
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(false);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Granular consent states (defaulting to false under GDPR)
  const [functionalAllowed, setFunctionalAllowed] = useState(false);
  const [analyticsAllowed, setAnalyticsAllowed] = useState(false);
  const [marketingAllowed, setMarketingAllowed] = useState(false);

  const isPrivacyPage =
    pathname === "/privacy" || pathname.endsWith("/privacy");

  // Load saved per-category preferences into the switches.
  const loadSavedSettings = () => {
    const record = parseConsentRecord(
      localStorage.getItem(CONSENT_SETTINGS_COOKIE),
    );
    if (!record) return null;

    setFunctionalAllowed(record.settings.functional);
    setAnalyticsAllowed(record.settings.analytics);
    setMarketingAllowed(record.settings.marketing);
    return record;
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: run once on mount
  useEffect(() => {
    setMounted(true);
    const consentRecord = loadSavedSettings();

    // No prior consent, or policy/categories changed → ask again (RGPD).
    // Never auto-open on the privacy page (avoid nagging there).
    if (!isPrivacyPage && !consentRecord) {
      setIsVisible(true);
    }
  }, []);

  // Manual re-open (e.g. "Cookie settings" link). Opens the granular panel.
  // biome-ignore lint/correctness/useExhaustiveDependencies: stable handler
  useEffect(() => {
    const handler = () => {
      loadSavedSettings();
      setIsCustomizing(true);
      setIsVisible(true);
    };
    window.addEventListener("jb:open-cookie-settings", handler);
    return () => window.removeEventListener("jb:open-cookie-settings", handler);
  }, []);

  if (!mounted) return null;

  const saveConsent = (
    status: "accepted" | "declined" | "custom",
    settings: { functional: boolean; analytics: boolean; marketing: boolean },
  ) => {
    // Proof-of-consent record (RGPD accountability): what, when, which version.
    const record = createConsentRecord(status, settings);
    const serializedRecord = JSON.stringify(record);

    // 1. Save to Local Storage
    localStorage.setItem("cookie-consent", status);
    localStorage.setItem(CONSENT_SETTINGS_COOKIE, serializedRecord);
    localStorage.setItem("cookie-consent-version", String(CONSENT_VERSION));
    localStorage.setItem("cookie-consent-record", serializedRecord);

    // 2. Save to document.cookie (6 months — ePrivacy/CNPD: consent ≤ 6 months)
    const maxAge = 180 * 24 * 60 * 60; // 6 months in seconds
    // biome-ignore lint/suspicious/noDocumentCookie: Necessário para o Next.js Middleware ler o consentimento no servidor
    document.cookie = `cookie-consent=${status}; path=/; max-age=${maxAge}; SameSite=Lax; Secure`;
    // biome-ignore lint/suspicious/noDocumentCookie: Necessário para o Next.js Middleware ler o consentimento no servidor
    document.cookie = `${CONSENT_SETTINGS_COOKIE}=${encodeURIComponent(serializedRecord)}; path=/; max-age=${maxAge}; SameSite=Lax; Secure`;

    window.dispatchEvent(new Event(ANALYTICS_CONSENT_CHANGE_EVENT));

    setIsVisible(false);
  };

  const handleAcceptAll = () => {
    const allEnabled = { functional: true, analytics: true, marketing: true };
    setFunctionalAllowed(true);
    setAnalyticsAllowed(true);
    setMarketingAllowed(true);
    saveConsent("accepted", allEnabled);
  };

  const handleDecline = () => {
    const allDisabled = {
      functional: false,
      analytics: false,
      marketing: false,
    };
    setFunctionalAllowed(false);
    setAnalyticsAllowed(false);
    setMarketingAllowed(false);
    saveConsent("declined", allDisabled);
  };

  const handleSavePreferences = () => {
    const customSettings = {
      functional: functionalAllowed,
      analytics: analyticsAllowed,
      marketing: marketingAllowed,
    };
    saveConsent("custom", customSettings);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
          layout
          className="fixed bottom-3 max-md:[body:has(#arena-bottom-nav)_&]:bottom-[5.25rem] left-1/2 z-50 w-full max-w-xl -translate-x-1/2 px-2 sm:bottom-5 sm:max-w-2xl sm:px-4"
        >
          <div className="max-h-[min(85dvh,calc(100dvh-6rem))] overflow-y-auto rounded-2xl border border-arena-border bg-arena-bg-sec p-3 shadow-xl sm:p-4">
            <motion.div
              layout
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
            >
              {!isCustomizing ? (
                <section aria-label={t("title")} className="space-y-2">
                  <p className="text-sm leading-5 text-arena-text-sec">
                    {t("shortDescription")}{" "}
                    <a
                      href="/privacy"
                      className="press font-medium underline underline-offset-2"
                    >
                      {t("privacyPolicy")}
                    </a>
                  </p>
                  <div className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[auto_1fr_1fr]">
                    <button
                      type="button"
                      onClick={() => setIsCustomizing(true)}
                      className="press col-span-2 min-h-11 w-full break-words px-1 text-sm font-medium text-arena-text-sec underline underline-offset-4 sm:col-span-1 sm:w-auto"
                    >
                      {t("customize")}
                    </button>
                    {(["rejectAll", "acceptAll"] as const).map(choice => (
                      <button
                        key={choice}
                        type="button"
                        onClick={
                          choice === "acceptAll"
                            ? handleAcceptAll
                            : handleDecline
                        }
                        className="press min-h-11 min-w-0 break-words rounded-xl border border-arena-text-muted/60 bg-arena-surface-el px-2 py-1 text-xs font-semibold text-arena-text hover:border-arena-primary sm:text-sm"
                      >
                        {t(choice)}
                      </button>
                    ))}
                  </div>
                </section>
              ) : (
                // Vista 2: Painel de Definições Granular (Personalizado)
                <div className="space-y-4 sm:space-y-5">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsCustomizing(false)}
                      aria-label={t("back")}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-arena-border bg-arena-surface text-arena-text-sec transition-all hover:bg-arena-surface-el hover:text-arena-text active:scale-95"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <h2 className="font-sora text-base font-bold tracking-wide text-arena-text sm:text-lg">
                      {t("title")}
                    </h2>
                  </div>

                  {/* Lista de Categorias de Cookies */}
                  <div className="scrollbar-thin scrollbar-thumb-arena-border max-h-[45vh] space-y-3 overflow-y-auto pr-1 sm:max-h-[300px] sm:space-y-3.5">
                    {/* Estritamente Necessários */}
                    <div className="flex items-start justify-between gap-2 rounded-xl border border-arena-border/50 bg-arena-surface p-3 transition-colors hover:bg-arena-surface-el sm:gap-4 sm:p-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-sora text-sm font-bold text-arena-text">
                            {t("categories.necessary.title")}
                          </span>
                          <span className="rounded-md bg-arena-primary/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-arena-primary uppercase">
                            {t("alwaysActive")}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-arena-text-sec">
                          {t("categories.necessary.description")}
                        </p>
                      </div>
                      <Switch
                        aria-label={t("categories.necessary.title")}
                        checked={true}
                        disabled
                        className="mt-1 shrink-0"
                      />
                    </div>

                    {/* Funcionais e Preferências */}
                    <div className="flex items-start justify-between gap-2 rounded-xl border border-arena-border/50 bg-arena-surface p-3 transition-colors hover:bg-arena-surface-el sm:gap-4 sm:p-4">
                      <div className="space-y-1">
                        <span className="font-sora text-sm font-bold text-arena-text">
                          {t("categories.functional.title")}
                        </span>
                        <p className="text-xs leading-relaxed text-arena-text-sec">
                          {t("categories.functional.description")}
                        </p>
                      </div>
                      <Switch
                        aria-label={t("categories.functional.title")}
                        checked={functionalAllowed}
                        onCheckedChange={setFunctionalAllowed}
                        className="mt-1"
                      />
                    </div>

                    {/* Estatísticas de Desempenho */}
                    <div className="flex items-start justify-between gap-2 rounded-xl border border-arena-border/50 bg-arena-surface p-3 transition-colors hover:bg-arena-surface-el sm:gap-4 sm:p-4">
                      <div className="space-y-1">
                        <span className="font-sora text-sm font-bold text-arena-text">
                          {t("categories.analytics.title")}
                        </span>
                        <p className="text-xs leading-relaxed text-arena-text-sec">
                          {t("categories.analytics.description")}
                        </p>
                      </div>
                      <Switch
                        aria-label={t("categories.analytics.title")}
                        checked={analyticsAllowed}
                        onCheckedChange={setAnalyticsAllowed}
                        className="mt-1"
                      />
                    </div>

                    {/* Marketing e Publicidade */}
                    <div className="flex items-start justify-between gap-2 rounded-xl border border-arena-border/50 bg-arena-surface p-3 transition-colors hover:bg-arena-surface-el sm:gap-4 sm:p-4">
                      <div className="space-y-1">
                        <span className="font-sora text-sm font-bold text-arena-text">
                          {t("categories.marketing.title")}
                        </span>
                        <p className="text-xs leading-relaxed text-arena-text-sec">
                          {t("categories.marketing.description")}
                        </p>
                      </div>
                      <Switch
                        aria-label={t("categories.marketing.title")}
                        checked={marketingAllowed}
                        onCheckedChange={setMarketingAllowed}
                        className="mt-1"
                      />
                    </div>
                  </div>

                  {/* Rodapé da Configuração */}
                  <div className="grid grid-cols-2 gap-2 border-t border-arena-border/50 pt-3 sm:flex sm:flex-row sm:items-center sm:justify-end sm:gap-2.5">
                    <Button
                      variant="outline"
                      onClick={handleDecline}
                      className="h-10 min-h-[44px] w-full rounded-xl border border-arena-border bg-arena-surface-el px-3 text-xs font-bold text-arena-text transition-all hover:bg-arena-surface active:scale-[0.97] sm:w-auto sm:px-5 sm:text-sm"
                    >
                      {t("rejectAll")}
                    </Button>
                    <Button
                      onClick={handleAcceptAll}
                      className="h-10 min-h-[44px] w-full rounded-xl bg-arena-primary px-3 text-xs font-black text-arena-on-primary shadow-lg shadow-arena-primary/20 transition-all hover:bg-arena-primary/90 hover:shadow-arena-primary/30 active:scale-[0.97] sm:order-3 sm:w-auto sm:px-7 sm:text-sm"
                    >
                      {t("acceptAll")}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleSavePreferences}
                      className="col-span-2 h-10 min-h-[44px] w-full rounded-xl border border-arena-border/60 bg-transparent px-4 text-xs font-bold text-arena-text-sec transition-all hover:bg-arena-surface hover:text-arena-text active:scale-[0.97] sm:order-2 sm:w-auto sm:px-5 sm:text-sm"
                    >
                      {t("savePreferences")}
                    </Button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
