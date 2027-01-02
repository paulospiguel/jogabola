import type { Locale } from "./configs";

export async function loadMessages(
  locale: string,
): Promise<Record<string, unknown>> {
  switch (locale as Locale) {
    case "en":
      return (await import("../locales/en.json")).default;
    case "es":
      return (await import("../locales/es.json")).default;
    case "fr":
      return (await import("../locales/fr.json")).default;
    default:
      return (await import("../locales/pt.json")).default;
  }
}
