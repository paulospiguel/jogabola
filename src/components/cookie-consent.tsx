"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  ChartColumn,
  Check,
  Cookie,
  LockKeyhole,
  Megaphone,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Dialog, Switch } from "radix-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { readPreferences, storePreferences } from "@/lib/browser-consent";
import {
  CONSENT_SETTINGS_COOKIE,
  type ConsentSettings,
  type ConsentStatus,
} from "@/lib/consent";
import "./cookie-consent.css";

const none: ConsentSettings = {
  functional: false,
  analytics: false,
  marketing: false,
};
const all: ConsentSettings = {
  functional: true,
  analytics: true,
  marketing: true,
};
const categories = [
  ["necessary", LockKeyhole],
  ["functional", SlidersHorizontal],
  ["analytics", ChartColumn],
  ["marketing", Megaphone],
] as const;

function PrivacyLink() {
  const t = useTranslations("cookieConsent");
  return (
    <a
      href="/privacy"
      target="_blank"
      rel="noopener noreferrer"
      className="press jb-cookie-link"
    >
      {t("privacyPolicy")}
      <ArrowUpRight size={16} aria-hidden />
    </a>
  );
}

interface CookieOptionsProps {
  settings: ConsentSettings;
  onChange: (value: ConsentSettings) => void;
}

function CookieOptions({ settings, onChange }: CookieOptionsProps) {
  const t = useTranslations("cookieConsent");
  return (
    <div className="jb-cookie-options">
      {categories.map(([id, Icon]) => {
        const name = t(`categories.${id}.title`);
        return (
          <div className="jb-cookie-row" key={id}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2.5">
                <Icon aria-hidden size={20} />
                {name}
              </h3>
              {id === "necessary" ? (
                <span>{t("alwaysActive")}</span>
              ) : (
                <Switch.Root
                  className="press jb-cookie-switch"
                  aria-label={name}
                  aria-describedby={`cookie-info-${id}`}
                  checked={settings[id]}
                  onCheckedChange={v => onChange({ ...settings, [id]: v })}
                >
                  <span aria-hidden>
                    <Check size={14} strokeWidth={3} />
                    <Switch.Thumb />
                  </span>
                </Switch.Root>
              )}
            </div>
            <p id={`cookie-info-${id}`}>{t(`categories.${id}.description`)}</p>
          </div>
        );
      })}
    </div>
  );
}

// The first-visit trigger disappears after a decision. Return keyboard users to the page.
function focusPage() {
  const main = document.querySelector("main");
  if (!main) return;
  const temporary = !main.hasAttribute("tabindex");
  if (temporary) main.tabIndex = -1;
  main.focus({ preventScroll: true });
  if (temporary)
    main.addEventListener("blur", () => main.removeAttribute("tabindex"), {
      once: true,
    });
}

export default function CookieConsent() {
  const t = useTranslations("cookieConsent");
  const pathname = usePathname();
  const [ask, setAsk] = useState(false);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [settings, setSettings] = useState(none);
  const opener = useRef<HTMLElement | null>(null);
  const showBanner = ask && !pathname.endsWith("/privacy");

  const customize = useCallback(() => {
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setSettings(readPreferences()?.settings ?? none);
    setOpen(true);
  }, []);

  useEffect(() => {
    const sync = () => {
      const saved = readPreferences();
      setAsk(!saved);
      setSettings(saved?.settings ?? none);
      setOpen(false);
      setFailed(false);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === CONSENT_SETTINGS_COOKIE || e.key === null) sync();
    };
    sync();
    window.addEventListener("storage", onStorage);
    window.addEventListener("jb:open-cookie-settings", customize);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("jb:open-cookie-settings", customize);
    };
  }, [customize]);

  function save(status: ConsentStatus) {
    const success = storePreferences(
      status,
      status === "custom" ? settings : status === "accepted" ? all : none,
    );
    setFailed(!success);
    if (success) {
      if (!open) focusPage();
      setOpen(false);
      setAsk(false);
    } else {
      setSettings(none);
    }
  }

  const decisions = (
    <div className="jb-cookie-decisions">
      <button className="press" type="button" onClick={() => save("declined")}>
        {t("rejectAll")}
      </button>
      <button className="press" type="button" onClick={() => save("accepted")}>
        {t("acceptAll")}
      </button>
    </div>
  );
  const error = failed && (
    <div role="alert" className="jb-cookie-error">
      {t("storageError")}
      <button
        type="button"
        className="press"
        aria-label={t("close")}
        onClick={() => {
          setFailed(false);
          setAsk(false);
          setOpen(false);
        }}
      >
        <X size={20} aria-hidden />
      </button>
    </div>
  );

  return (
    <>
      {showBanner && (
        <aside
          data-cookie-banner=""
          className="jb-cookie jb-cookie-banner"
          aria-labelledby="cookie-title"
          data-hidden={open}
        >
          <section>
            <div className="flex items-center justify-between gap-2">
              <h2 id="cookie-title" className="flex items-center gap-2.5">
                <span>
                  <Cookie aria-hidden size={22} strokeWidth={2.1} />
                </span>
                {t("title")}
              </h2>
              <button
                type="button"
                className="press jb-cookie-edit"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={customize}
              >
                <SlidersHorizontal size={18} aria-hidden />
                {t("customize")}
              </button>
            </div>
            <p>{t("shortDescription")}</p>
            <PrivacyLink />
          </section>
          {!open && error}
          {decisions}
        </aside>
      )}

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="jb-cookie-shade" />
          <Dialog.Content
            className="jb-cookie jb-cookie-sheet"
            onCloseAutoFocus={event => {
              event.preventDefault();
              if (opener.current?.isConnected)
                opener.current.focus({ preventScroll: true });
              else focusPage();
            }}
          >
            <div className="jb-cookie-header">
              <Dialog.Close
                className="press"
                aria-label={showBanner ? t("back") : t("close")}
              >
                {showBanner ? (
                  <ArrowLeft size={24} aria-hidden />
                ) : (
                  <X size={22} aria-hidden />
                )}
              </Dialog.Close>
              <Dialog.Title>{t("preferencesTitle")}</Dialog.Title>
            </div>
            <div className="jb-cookie-scroll">
              <Dialog.Description>
                {t("description")} <br />
                {t("review")}
              </Dialog.Description>
              <PrivacyLink />
              <CookieOptions settings={settings} onChange={setSettings} />
            </div>
            <div className="jb-cookie-actions">
              {error}
              {decisions}
              <button
                type="button"
                className="press jb-cookie-save"
                onClick={() => save("custom")}
              >
                {t("savePreferences")}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
