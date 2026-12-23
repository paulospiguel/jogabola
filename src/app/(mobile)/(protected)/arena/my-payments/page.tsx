import { Wallet } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import { ScreenHeader } from "@/components/arena/screen-header";
import {
  listPersonalPayments,
  paymentNeedsAction,
} from "@/db/queries/personal-callups";
import { getCachedSession } from "@/lib/get-session";
import {
  resolvePaymentIntlLocale,
  toUiPaymentStatus,
} from "@/lib/payment-status";

export default async function PersonalPaymentsPage() {
  const session = await getCachedSession();
  if (!session?.user.id) notFound();

  const [t, locale, payments] = await Promise.all([
    getTranslations("personalCallups"),
    getLocale(),
    listPersonalPayments(session.user.id),
  ]);
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <ScreenHeader
        title={t("payments")}
        back={{ href: "/arena", label: t("back") }}
      />
      {payments.length ? (
        <ul className="grid gap-2">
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
                    {new Intl.NumberFormat(resolvePaymentIntlLocale(locale), {
                      style: "currency",
                      currency: payment.currency,
                    }).format(payment.amount / 100)}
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
