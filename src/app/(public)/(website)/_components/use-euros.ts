import { useLocale } from "next-intl";
import { useMemo } from "react";

/** Formats euro amounts for the current locale, without needless decimals. */
export function useEuros() {
  const locale = useLocale();
  return useMemo(() => {
    const euros = new Intl.NumberFormat(locale === "pt" ? "pt-PT" : locale, {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 0,
    });
    return (amount: number) => euros.format(amount);
  }, [locale]);
}
