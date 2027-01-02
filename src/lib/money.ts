import { resolvePaymentIntlLocale } from "@/lib/payment-status";

// Building a formatter is slow, and the app only uses a few combinations.
const formatters = new Map<string, Intl.NumberFormat>();

/** Formats an amount in cents for the app language, such as "pt". */
export function formatMoney(
  cents: number,
  currency: string | null | undefined,
  locale: string,
): string {
  const code = currency || "EUR";
  const key = `${locale}:${code}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(resolvePaymentIntlLocale(locale), {
      style: "currency",
      currency: code,
    });
    formatters.set(key, formatter);
  }
  return formatter.format(cents / 100);
}
