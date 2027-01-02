import { useLocale, useTranslations } from "next-intl";
import type { Charge } from "@/hooks/use-payments";
import { resolvePaymentIntlLocale } from "@/lib/payment-status";
import { eventLabel } from "../ledger";
export function useChargeFormat() {
  const locale = resolvePaymentIntlLocale(useLocale()),
    t = useTranslations("charges"),
    p = useTranslations("arenaPayments"),
    c = useTranslations("common"),
    result = useTranslations("paymentResult");
  const money = (cents: number, code: string) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      minimumFractionDigits: cents % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(cents / 100);
  const amount = (row: Charge) => money(row.amountCents, row.currency);
  const event = (row: Charge) => eventLabel(row, locale);
  const method = (key: string) =>
    key === "cash"
      ? t("cash")
      : key === "mbway" || key === "transfer" || key === "stripe"
        ? p(`methods.${key}`)
        : key === "unselected"
          ? result("methods.unselected")
          : key;
  return { locale, t, p, c, money, amount, event, method };
}
