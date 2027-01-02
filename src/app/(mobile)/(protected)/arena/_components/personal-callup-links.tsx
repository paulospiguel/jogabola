import { CalendarDays, Wallet } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { getPersonalBalance } from "@/db/queries/personal-callups";
import { resolvePaymentIntlLocale } from "@/lib/payment-status";

export async function PersonalCallupLinks({ userId }: { userId: string }) {
  const [t, locale, balance] = await Promise.all([
    getTranslations("personalCallups"),
    getLocale(),
    getPersonalBalance(userId),
  ]);
  const label = balance
    .map(({ currency, amount }) =>
      new Intl.NumberFormat(resolvePaymentIntlLocale(locale), {
        style: "currency",
        currency,
      }).format(amount / 100),
    )
    .join(" · ");
  return (
    <nav
      className="my-3 grid w-full gap-2 sm:grid-cols-2"
      aria-label={t("personal")}
    >
      <Link
        href="/arena/my-games"
        className="press flex min-h-11 items-center gap-2 rounded-arena-control border border-arena-border bg-arena-surface px-3 font-semibold text-arena-text"
      >
        <CalendarDays size={18} aria-hidden />
        {t("games")}
      </Link>
      <Link
        href="/arena/my-payments"
        className="press flex min-h-11 flex-wrap items-center gap-2 rounded-arena-control border border-arena-border bg-arena-surface px-3 font-semibold text-arena-text"
      >
        <Wallet size={18} aria-hidden />
        {label ? (
          <>
            <span>{t("due", { amount: label })}</span>
            <span className="ml-auto text-arena-primary">{t("pay")}</span>
          </>
        ) : (
          t("payments")
        )}
      </Link>
    </nav>
  );
}
