import { createTranslator } from "next-intl";
import { defaultLocale, type Locale, locales } from "@/i18n/configs";
import en from "@/locales/en.json";
import es from "@/locales/es.json";
import fr from "@/locales/fr.json";
import pt from "@/locales/pt.json";

const messages: Record<string, Record<string, unknown>> = { pt, en, es, fr };

/**
 * Text for one recipient. Emails cannot use the request translator: the
 * recipient may read another language, and cron has no request.
 */
export function emailMessages(
  language?: string | null,
  namespace: "emails" | "teamInvitation" | "teamStaff" = "emails",
) {
  const locale: Locale =
    locales.find(item => item === language) ?? defaultLocale;
  // biome-ignore lint/suspicious/noExplicitAny: catalogs of the four languages share one shape, checked by tests.
  const t = createTranslator<Record<string, any>, string>({
    locale,
    messages: messages[locale],
    namespace,
  });
  return { locale, t };
}

/** Dates and hours in emails always use Lisbon time. */
export function emailDate(
  value: Date,
  locale: Locale,
  options: Intl.DateTimeFormatOptions,
) {
  const region = locale === "pt" ? "pt-PT" : locale === "en" ? "en-GB" : locale;
  return new Intl.DateTimeFormat(region, {
    ...options,
    timeZone: "Europe/Lisbon",
  }).format(value);
}

/** Portuguese keeps the text it already had, such as "EUR 4,00". */
export function emailAmount(
  cents: number,
  currency: string,
  locale: Locale,
  portuguese: string,
) {
  if (locale === "pt") return portuguese;
  return new Intl.NumberFormat(locale === "en" ? "en-GB" : locale, {
    style: "currency",
    currency,
  }).format(cents / 100);
}
