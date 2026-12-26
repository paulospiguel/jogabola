import { ChevronRight, Languages, LogOut, Menu, Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { setLocale } from "@/actions/locale.actions";
import { Sheet, SheetTrigger } from "@/components/ui/sheet";
import { LANGUAGES } from "@/constants/languages";
import { useAppearanceChoice } from "@/hooks/use-appearance-choice";
import { type Locale, locales } from "@/i18n/configs";
import { APPEARANCES } from "@/lib/arena-theme";
import { signOut } from "@/lib/auth-client";
import { ChoiceMark, ChoiceSheet } from "./choice-sheet";

export function OnboardingMenu({ disabled }: { disabled: boolean }) {
  const { preference, choose, customizable } = useAppearanceChoice();
  const locale = useLocale() as Locale;
  const t = useTranslations();
  const router = useRouter();
  const [languages, showLanguages] = useState(false);
  const [menu, setMenu] = useState(false);
  const [theme, setTheme] = useState(false);
  const [busy, start] = useTransition();
  const [error, setError] = useState(false);

  function change(lang?: Locale) {
    start(async () => {
      setError(false);
      try {
        if (lang) {
          if (lang !== locale) {
            const result = await setLocale(lang);
            if (!result.success) {
              setError(true);
              return;
            }
            router.refresh();
          }
          setMenu(false);
        } else {
          const result = await signOut();
          if (result.error) setError(true);
          else window.location.replace("/auth");
        }
      } catch {
        setError(true);
      }
    });
  }

  return (
    <div className="journey-tools">
      {customizable && (
        <Sheet open={theme} onOpenChange={setTheme}>
          <SheetTrigger
            className="press"
            disabled={disabled}
            aria-label={t("ArenaAppearance.title")}
          >
            <Sun size={21} />
            <Moon size={21} />
          </SheetTrigger>
          <ChoiceSheet title={t("ArenaAppearance.title")}>
            <div className="journey-list">
              {APPEARANCES.map(mode => (
                <button
                  key={mode}
                  type="button"
                  className="press"
                  aria-pressed={preference === mode}
                  onClick={() => {
                    choose(mode);
                    setTheme(false);
                  }}
                >
                  {t(`ArenaAppearance.${mode}`)}
                  <ChoiceMark checked={mode === preference} />
                </button>
              ))}
            </div>
          </ChoiceSheet>
        </Sheet>
      )}
      <Sheet
        open={menu}
        onOpenChange={v => {
          if (!busy) {
            setMenu(v);
            showLanguages(false);
            setError(false);
          }
        }}
      >
        <SheetTrigger
          className="press"
          aria-label={t("onboarding.menu.open")}
          disabled={disabled}
        >
          <Menu size={24} />
        </SheetTrigger>
        <ChoiceSheet
          title={languages ? t("onboarding.menu.language") : t("common.menu")}
        >
          <div className="journey-list">
            {languages ? (
              locales.map(lang => (
                <button
                  key={lang}
                  type="button"
                  className="press"
                  disabled={busy}
                  onClick={() => change(lang)}
                  aria-pressed={locale === lang}
                >
                  {LANGUAGES[lang].nativeName}
                  <ChoiceMark checked={locale === lang} />
                </button>
              ))
            ) : (
              <>
                <button
                  type="button"
                  className="press"
                  disabled={busy}
                  onClick={() => showLanguages(true)}
                >
                  <Languages size={21} />
                  {t("entry.language")}
                  <span>{LANGUAGES[locale].nativeName}</span>
                  <ChevronRight size={18} />
                </button>
                <button
                  type="button"
                  className="press journey-logout"
                  disabled={busy}
                  onClick={() => change()}
                >
                  <LogOut size={21} />
                  {t(
                    busy
                      ? "onboarding.menu.loggingOut"
                      : "onboarding.menu.logout",
                  )}
                </button>
              </>
            )}
            {error && <p role="alert">{t("onboarding.errors.unexpected")}</p>}
          </div>
        </ChoiceSheet>
      </Sheet>
    </div>
  );
}
