"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { PAYMENT_STATUS } from "@/constants/payments";
import { useMyPaymentForEvent } from "@/hooks/use-my-payment-for-event";
import {
  resolvePaymentIntlLocale,
  toUiPaymentStatus,
} from "@/lib/payment-status";

const OWED: string[] = [
  PAYMENT_STATUS.PENDING,
  PAYMENT_STATUS.REJECTED,
  PAYMENT_STATUS.FAILED,
];

/** What a paid event costs the athlete, and what is still owed once confirmed. */
export function AttendanceCost({
  event,
  status,
}: {
  event: {
    id: number;
    slug?: string | null;
    priceCents?: number;
    currency?: string;
    cancellationFineCents?: number;
  };
  status: string | null;
}) {
  const t = useTranslations("personalCallups");
  const labels = useTranslations("athleteEventPublic.labels");
  const callups = useTranslations("callups");
  const locale = useLocale();
  const confirmed = status === ATTENDANCE_STATUS.CONFIRMED;
  const { payment } = useMyPaymentForEvent(
    event.id,
    confirmed && Boolean(event.priceCents),
  );
  if (!event.priceCents) return null;

  const money = (cents: number) =>
    new Intl.NumberFormat(resolvePaymentIntlLocale(locale), {
      style: "currency",
      currency: event.currency || "EUR",
    }).format(cents / 100);
  const owed = confirmed && payment && OWED.includes(payment.status);

  return (
    <div className="mb-3 text-arena-body text-arena-text-sec">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-arena-text">
          {owed
            ? t("due", { amount: money(payment.amountCents) })
            : `${labels("price")}: ${money(payment?.amountCents ?? event.priceCents)}`}
        </span>
        {owed ? (
          <Link
            className="press inline-flex min-h-11 items-center px-2 font-bold text-arena-primary"
            href={`/event/${event.slug || event.id}?openPayment=1`}
          >
            {t("pay")}
          </Link>
        ) : (
          confirmed &&
          payment && (
            <span className="font-semibold">
              {t(`paymentState.${toUiPaymentStatus(payment.status)}`)}
            </span>
          )
        )}
      </div>
      {!!event.cancellationFineCents && (
        <p>
          {callups("fineRule", { amount: money(event.cancellationFineCents) })}
        </p>
      )}
    </div>
  );
}
