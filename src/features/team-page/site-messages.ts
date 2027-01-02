import "server-only";
import type { AbstractIntlMessages } from "next-intl";
import { loadMessages } from "@/i18n/messages";

/** Only what the public team site uses, to keep the page light. */
export async function siteMessages(
  locale: string,
): Promise<AbstractIntlMessages> {
  const { teamPage, growth } = await loadMessages(locale);
  return { teamPage, growth } as AbstractIntlMessages;
}
