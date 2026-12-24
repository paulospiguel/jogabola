import { createTranslator } from "next-intl";
import { defaultLocale, locales } from "@/i18n/configs";
import { formatArenaDate } from "@/lib/arena-date";

export async function callupMessages(language?: string | null) {
  const locale = locales.find(item => item === language) ?? defaultLocale;
  const messages = (await import(`../locales/${locale}.json`)).default;
  return createTranslator({ locale, messages, namespace: "callupWorkflow" });
}

/** Subject, body and schedule line shared by the in-app notice and the email. */
export async function callupText(
  language: string | null | undefined,
  kind: "invitation" | "reminder" | "promotion" | "changed" | "cancelled",
  event: { title: string; startsAt: Date; location: string },
) {
  const t = await callupMessages(language);
  const { title, location, startsAt } = event;
  return {
    t,
    title: t(`${kind}Title`, { title }),
    message: t(`${kind}Body`, { title }),
    details: t("eventDetails", {
      when: formatArenaDate(
        startsAt,
        locales.find(item => item === language) ?? defaultLocale,
        { style: "long", timeZone: "Europe/Lisbon" },
      ),
      place: location,
    }),
  };
}
