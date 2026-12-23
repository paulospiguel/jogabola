import { createTranslator } from "next-intl";
import { defaultLocale, locales } from "@/i18n/configs";

export async function callupMessages(language?: string | null) {
  const locale = locales.find(item => item === language) ?? defaultLocale;
  const messages = (await import(`../locales/${locale}.json`)).default;
  return createTranslator({ locale, messages, namespace: "callupWorkflow" });
}
