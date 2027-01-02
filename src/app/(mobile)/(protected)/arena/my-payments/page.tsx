import { Wallet } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { ScreenHeader } from "@/components/arena/screen-header";
import {
  listPersonalFines,
  listPersonalPayments,
  paymentNeedsAction,
} from "@/db/queries/personal-callups";
import { isEnabled } from "@/lib/features";
import { getCachedSession } from "@/lib/get-session";
import {
  resolvePaymentIntlLocale,
  toUiPaymentStatus,
} from "@/lib/payment-status";

export default async function PersonalPaymentsPage() {
  const session = await getCachedSession();
  if (!session?.user.id) notFound();

  const [t, locale, payments, fines] = await Promise.all([
    getTranslations("personalCallups"),
    getLocale(),
    listPersonalPayments(session.user.id),
    isEnabled("fines") ? listPersonalFines(session.user.id) : [],
  ]);
  const money = (cents: number, currency: string) =>
    new Intl.NumberFormat(resolvePaymentIntlLocale(locale), {
      style: "currency",
      currency,
    }).format(cents / 100);
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <ScreenHeader
        title={t("payments")}
        back={{ href: "/arena", label: t("back") }}
      />
      {fines.length > 0 && (
        <section className="space-y-2 rounded-arena-control border border-arena-danger bg-arena-surface p-3">
          <h2 className="font-bold">{t("fines")}</h2>
          <ul className="space-y-1">
            {fines.map(fine => (
              <li
                key={fine.id}
                className="flex flex-wrap justify-between gap-2 wrap-anywhere"
              >
                <span>
                  {fine.title} · {fine.team}
                </span>
                <strong>{money(fine.amount, fine.currency)}</strong>
              </li>
            ))}
          </ul>
          <p className="text-arena-text-sec">{t("finesHint")}</p>
        </section>
      )}
      {payments.length ? (
        <ul className="motion-lineup grid gap-2">
          {payments.map(payment => {
            const due = paymentNeedsAction(payment.status, payment.eventStatus);
            const cancelled =
              !due &&
              (payment.eventStatus === "cancelled" ||
                payment.eventStatus === "canceled");
            return (
              <li key={payment.id}>
                <Link
                  className="press flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-arena-control border border-arena-border bg-arena-surface p-3"
                  href={
                    due
                      ? `/event/${payment.shareToken}?openPayment=1`
                      : `/event/${payment.shareToken}/payment/result/${payment.id}`
                  }
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    <strong className="wrap-anywhere">{payment.title}</strong>
                    <span className="text-arena-text-sec">
                      {payment.team}
                      {cancelled && <> · {t("cancelled")}</>}
                    </span>
                  </span>
                  <span className="flex items-center gap-2 font-semibold">
                    {money(payment.amount, payment.currency)}
                    <span
                      className={
                        due ? "text-arena-primary" : "text-arena-text-sec"
                      }
                    >
                      {due
                        ? t("pay")
                        : t(
                            `paymentState.${toUiPaymentStatus(payment.status)}`,
                          )}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <ArenaEmptyState
          icon={Wallet}
          title={t("emptyPayments")}
          description={t("emptyPaymentsHint")}
          action={
            <Link
              className="press font-semibold text-arena-primary"
              href="/arena/my-games"
            >
              {t("games")}
            </Link>
          }
        />
      )}
    </div>
  );
}
