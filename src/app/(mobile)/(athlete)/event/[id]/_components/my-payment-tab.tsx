"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { LoadingStatus } from "@/components/ui/page-loader";
import { PAYMENT_STATUS } from "@/constants/payments";
import { useMyPaymentForEvent } from "@/hooks/use-my-payment-for-event";
import { formatArenaDate } from "@/lib/arena-date";
import {
  getPaymentErrorTranslationKey,
  resolvePaymentIntlLocale,
} from "@/lib/payment-status";
import { cn } from "@/lib/utils";
import { PaymentStatusChangeAnimation } from "./payment-status-change-animation";

interface MyPaymentTabProps {
  eventId: number;
  eventRef: string;
}

import {
  formatCurrency,
  formatMethod,
  getStatusConfig,
} from "../_utils/event-payment-display";

export function MyPaymentTab({ eventId, eventRef }: MyPaymentTabProps) {
  const locale = useLocale();
  const intlLocale = resolvePaymentIntlLocale(locale);
  const t = useTranslations("paymentResult");
  const { payment, isLoading, error } = useMyPaymentForEvent(eventId);

  if (isLoading) {
    return (
      <LoadingStatus
        label={t("loading")}
        className="flex h-32 w-full justify-center px-4"
      />
    );
  }

  if (error) {
    return (
      <div className="flex h-32 items-center justify-center text-arena-danger text-sm px-4 py-4 text-center">
        {t(getPaymentErrorTranslationKey(error))}
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-arena-surface border border-arena-border mb-3 text-arena-text-muted">
          <Info size={24} />
        </div>
        <p className="text-[14px] font-semibold text-arena-text">
          {t("empty.title")}
        </p>
        <p className="text-[13px] text-arena-text-muted mt-1">
          {t("empty.description")}
        </p>
      </div>
    );
  }

  const status = payment.status ?? PAYMENT_STATUS.PENDING;
  // The debt is recorded on confirmation, long before anyone pays it.
  const unpaid =
    status === PAYMENT_STATUS.PENDING ||
    status === PAYMENT_STATUS.REJECTED ||
    status === PAYMENT_STATUS.FAILED;
  const { Icon, iconBg, iconColor, iconBorder, titleKey, captionKey } =
    getStatusConfig(status);
  const formattedCurrency = formatCurrency(
    payment.amountCents,
    payment.currency,
    intlLocale,
  );

  return (
    <div className="px-4 py-6">
      <PaymentStatusChangeAnimation
        key={`${payment.id}-${status}`}
        paymentId={payment.id}
        status={status}
      />
      <div className="flex flex-col items-center gap-5">
        {/* Status icon */}
        <div
          className={cn(
            "flex size-20 items-center justify-center rounded-full border-2",
            iconBg,
            iconBorder,
          )}
        >
          <Icon size={36} className={iconColor} strokeWidth={2.5} />
        </div>

        {/* Text block */}
        <div className="flex flex-col items-center gap-1.5 text-center">
          <h2 className="font-sora text-[20px] font-bold leading-tight text-arena-text">
            {t(titleKey)}
          </h2>
          {t(captionKey) && (
            <p className="text-[13px] text-arena-text-muted max-w-[280px]">
              {t(captionKey)}
            </p>
          )}
        </div>

        {/* Detail card */}
        <div className="w-full mt-2 rounded-[16px] border border-arena-border bg-arena-surface px-4 py-1">
          <div className="flex items-center justify-between py-2.5 border-b border-arena-border">
            <span className="text-[13px] text-arena-text-muted">
              {t("details.method")}
            </span>
            <span className="text-[13px] font-semibold text-arena-text">
              {formatMethod(payment.method, t)}
            </span>
          </div>

          {!unpaid && (
            <div className="flex items-center justify-between py-2.5 border-b border-arena-border">
              <span className="text-[13px] text-arena-text-muted">
                {t("details.date")}
              </span>
              <span className="text-[13px] font-semibold text-arena-text">
                {payment.updatedAt
                  ? formatArenaDate(payment.updatedAt, locale, {
                      showTime: false,
                      showYear: true,
                    })
                  : "—"}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between pb-2.5 pt-3">
            <span className="text-[13px] font-bold text-arena-text">
              {t("details.total")}
            </span>
            <span className={cn("text-[16px] font-bold", iconColor)}>
              {formattedCurrency}
            </span>
          </div>
        </div>
        {payment.method !== "unselected" && (
          <Link
            className="press inline-flex min-h-11 items-center gap-2 rounded-xl border border-arena-border px-4 font-semibold text-arena-primary"
            href={`/event/${eventRef}/payment/result/${payment.id}`}
          >
            {t("viewPayment")}
          </Link>
        )}
      </div>
    </div>
  );
}
