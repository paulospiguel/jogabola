"use client";

import { Check, ChevronDown, Globe, Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { setLocale } from "@/actions/locale.actions";
import { NationalityFlag } from "@/components/arena/nationality-flag";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Loader } from "@/components/ui/loader";
import { type Locale, locales } from "@/i18n/configs";
import { cn } from "@/lib/utils";

type Language = {
  nativeName: string;
  name: string;
  code: string;
  countryCode: string;
  flagLabel: string;
};

const LANGUAGES: Record<Locale, Language> = {
  pt: {
    nativeName: "Português",
    name: "locales.pt",
    code: "PT",
    countryCode: "pt",
    flagLabel: "Bandeira de Portugal",
  },
  en: {
    nativeName: "English",
    name: "locales.en",
    code: "EN",
    countryCode: "gb",
    flagLabel: "United Kingdom flag",
  },
  es: {
    nativeName: "Español",
    name: "locales.es",
    code: "ES",
    countryCode: "es",
    flagLabel: "Bandera de España",
  },
  fr: {
    nativeName: "Français",
    name: "locales.fr",
    code: "FR",
    countryCode: "fr",
    flagLabel: "Drapeau de France",
  },
};

export const LANGUAGE_FLAGS = LANGUAGES;

type LanguageDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: Locale;
  /** Locale currently being applied, if any. */
  pendingValue: Locale | null;
  pending: boolean;
  onSelect: (lang: Locale) => void;
  trigger: React.ReactNode;
  error?: string | null;
};

/** Flag-grid language picker shared by the site header and the app settings. */
export function LanguageDialog({
  open,
  onOpenChange,
  value: locale,
  pendingValue: pendingLocale,
  pending: isPending,
  onSelect,
  trigger,
  error,
}: LanguageDialogProps) {
  const t = useTranslations();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>

      <DialogContent
        overlayClassName="bg-black/55 backdrop-blur-sm"
        className="max-w-[min(92vw,440px)] overflow-hidden rounded-3xl border border-arena-border bg-arena-surface p-6 text-arena-text shadow-2xl sm:p-7 [&>button:last-child]:right-4 [&>button:last-child]:top-4 [&>button:last-child]:rounded-full [&>button:last-child]:border [&>button:last-child]:border-arena-border [&>button:last-child]:bg-arena-bg/80 [&>button:last-child]:text-arena-text-sec [&>button:last-child]:hover:border-arena-primary/40 [&>button:last-child]:hover:text-arena-text"
      >
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex size-11 items-center justify-center rounded-2xl border border-arena-primary/25 bg-arena-primary/10 text-arena-primary">
            <Globe className="size-5" strokeWidth={2} aria-hidden="true" />
          </div>
          <DialogTitle className="font-sora text-xl font-extrabold tracking-tight text-arena-text sm:text-2xl">
            {t("locales.placeholder")}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("locales.placeholder")}
          </DialogDescription>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {locales.map(lang => {
            const language = LANGUAGES[lang];
            const isSelected = lang === locale;
            const isSwitching = isPending && pendingLocale === lang;

            return (
              <button
                aria-busy={isSwitching}
                key={lang}
                type="button"
                disabled={isPending}
                aria-pressed={isSelected}
                onClick={() => onSelect(lang)}
                className={cn(
                  "press group flex min-h-[64px] w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arena-primary/70 disabled:cursor-not-allowed disabled:opacity-60",
                  isSelected
                    ? "border-arena-primary/60 bg-arena-primary/10 text-arena-text shadow-xs"
                    : "border-arena-border/80 bg-arena-bg/60 text-arena-text-sec hover:border-arena-primary/40 hover:bg-arena-bg hover:text-arena-text",
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <NationalityFlag
                    nationality={language.countryCode}
                    size={30}
                    className={cn(
                      "shrink-0",
                      isSelected && "ring-2 ring-arena-primary/50",
                    )}
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-extrabold leading-snug text-arena-text">
                      {language.nativeName}
                    </span>
                    <span className="block truncate text-xs font-medium text-arena-text-muted">
                      {t(language.name)}
                    </span>
                  </span>
                </span>

                {isSwitching ? (
                  <Loader className="text-arena-primary" />
                ) : isSelected ? (
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-arena-primary text-arena-on-primary">
                    <Check
                      className="size-3"
                      strokeWidth={3}
                      aria-hidden="true"
                    />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        {error ? (
          <p
            role="alert"
            className="mt-3 text-center text-sm font-semibold text-arena-danger"
          >
            {error}
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export default function LanguageSelector() {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const [isPending, startTransition] = useTransition();
  const [pendingLocale, setPendingLocale] = useState<Locale | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  const currentLanguage = LANGUAGES[locale] ?? LANGUAGES.pt;

  async function onLanguageChange(lang: Locale) {
    if (lang === locale || isPending) {
      setIsOpen(false);
      return;
    }

    setPendingLocale(lang);
    startTransition(async () => {
      const result = await setLocale(lang);

      if (result.success) {
        setIsOpen(false);
        router.refresh();
      }
      setPendingLocale(null);
    });
  }

  return (
    <LanguageDialog
      open={isOpen}
      onOpenChange={setIsOpen}
      value={locale}
      pendingValue={pendingLocale}
      pending={isPending}
      onSelect={onLanguageChange}
      trigger={
        <button
          type="button"
          disabled={isPending}
          className="press inline-flex h-11 items-center gap-1.5 rounded-full border border-arena-border/80 bg-arena-surface/90 px-2.5 text-xs font-bold text-arena-text shadow-xs transition-colors hover:border-arena-primary/50 hover:bg-arena-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arena-primary/70 disabled:cursor-not-allowed disabled:opacity-60"
          aria-label={t("locales.placeholder")}
        >
          <Languages
            className="size-4 text-arena-text-sec"
            aria-hidden="true"
          />
          <span className="tracking-wider">{currentLanguage.code}</span>
          <ChevronDown
            className="size-3.5 text-arena-text-muted"
            strokeWidth={2.2}
            aria-hidden="true"
          />
        </button>
      }
    />
  );
}
