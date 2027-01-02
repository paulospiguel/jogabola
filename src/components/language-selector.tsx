"use client";

import { Globe } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { setLocale } from "@/actions/locale.actions";
import { Loader } from "@/components/ui/loader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type Locale, locales } from "@/i18n/configs";
import { cn } from "@/lib/utils";

/** Each language in its own name, so anyone can find theirs. */
const NATIVE_NAMES: Record<Locale, string> = {
  pt: "Português",
  en: "English",
  es: "Español",
  fr: "Français",
};

interface LanguageSelectorProps {
  /** Show only the language code on narrow screens. */
  compact?: boolean;
}

export default function LanguageSelector({ compact }: LanguageSelectorProps) {
  const t = useTranslations("locales");
  const locale = useLocale() as Locale;
  const [isPending, startTransition] = useTransition();
  const [pendingLocale, setPendingLocale] = useState<Locale | null>(null);
  const router = useRouter();
  const selected = pendingLocale ?? locale;

  function changeLanguage(next: Locale) {
    if (next === locale || isPending) return;
    setPendingLocale(next);
    startTransition(async () => {
      const result = await setLocale(next);
      if (result.success) router.refresh();
      setPendingLocale(null);
    });
  }

  return (
    <Select
      value={selected}
      onValueChange={next => changeLanguage(next as Locale)}
      disabled={isPending}
    >
      <SelectTrigger
        aria-label={`${t("placeholder")}: ${NATIVE_NAMES[selected]}`}
        aria-busy={isPending}
        className="w-auto rounded-full bg-arena-surface px-4"
      >
        {isPending ? (
          <Loader className="size-4 shrink-0" />
        ) : (
          <Globe className="size-4 shrink-0" aria-hidden="true" />
        )}
        <SelectValue>
          {compact && <span className="uppercase sm:hidden">{selected}</span>}
          <span className={cn(compact && "max-sm:hidden")}>
            {NATIVE_NAMES[selected]}
          </span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        {locales.map(lang => (
          <SelectItem key={lang} value={lang} lang={lang}>
            {NATIVE_NAMES[lang]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
