"use client";

import { Check, Clock, Info, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { LoadingStatus } from "@/components/ui/page-loader";
import { PAYMENT_STATUS } from "@/constants/payments";
import { useMyPaymentForEvent } from "@/hooks/use-my-payment-for-event";
import {
  getPaymentErrorTranslationKey,
  isSettledPaymentStatus,
  resolvePaymentIntlLocale,
} from "@/lib/payment-status";
import { cn } from "@/lib/utils";
import { PaymentStatusChangeAnimation } from "./payment-status-change-animation";

interface MyPaymentTabProps {
  eventId: number;
}

type StatusConfig = {
  Icon: typeof Check | typeof Clock | typeof X;
  iconBg: string;
  iconColor: string;
  iconBorder: string;
  titleKey:
    | "paid.title"
    | "paid_unverified.title"
    | "failed.title"
    | "pending.title";
  captionKey:
    | "paid.caption"
    | "paid_unverified.caption"
    | "failed.caption"
    | "pending.caption";
};

function getStatusConfig(status: string): StatusConfig {
  switch (status) {
    case PAYMENT_STATUS.PAID:
    case PAYMENT_STATUS.APPROVED:
    case PAYMENT_STATUS.CREDITED:
      return {
        Icon: Check,
        iconBg: "bg-arena-success/15",
        iconColor: "text-arena-success",
        iconBorder: "border-arena-success/30",
        titleKey: "paid.title",
        captionKey: "paid.caption",
      };
    case PAYMENT_STATUS.PAID_UNVERIFIED:
    case PAYMENT_STATUS.REVIEW_REQUIRED:
      return {
        Icon: Clock,
        iconBg: "bg-arena-warning/15",
        iconColor: "text-arena-warning",
        iconBorder: "border-arena-warning/30",
        titleKey: "paid_unverified.title",
        captionKey: "paid_unverified.caption",
      };
    case PAYMENT_STATUS.FAILED:
    case PAYMENT_STATUS.REJECTED:
    case PAYMENT_STATUS.REFUNDED:
      return {
        Icon: X,
        iconBg: "bg-arena-danger/15",
        iconColor: "text-arena-danger",
        iconBorder: "border-arena-danger/30",
        titleKey: "failed.title",
        captionKey: "failed.caption",
      };
    default:
      return {
        Icon: Clock,
        iconBg: "bg-arena-warning/15",
        iconColor: "text-arena-warning",
        iconBorder: "border-arena-warning/30",
        titleKey: "pending.title",
        captionKey: "pending.caption",
      };
  }
}

function formatCurrency(
  amountCents: number,
  currency: string,
  intlLocale: string,
) {
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: currency || "EUR",
  }).format(amountCents / 100);
}

function formatMethod(
  method: string,
  t: ReturnType<typeof useTranslations<"paymentResult">>,
) {
  if (method === "mbway") return t("methods.mbway");
  if (method === "cash") return t("methods.cash");
  if (method === "stripe") return t("methods.stripe");
  return t("methods.unknown");
}

export function MyPaymentTab({ eventId }: MyPaymentTabProps) {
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
  const { Icon, iconBg, iconColor, iconBorder, titleKey, captionKey } =
    getStatusConfig(status);
  const formattedCurrency = formatCurrency(
    payment.amountCents,
    payment.currency,
    intlLocale,
  );

  return (
    <div className="px-4 py-6">
      <PaymentStatusChangeAnimation paymentId={payment.id} status={status} />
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

          <div className="flex items-center justify-between py-2.5 border-b border-arena-border">
            <span className="text-[13px] text-arena-text-muted">
              {t("details.date")}
            </span>
            <span className="text-[13px] font-semibold text-arena-text">
              {payment.createdAt
                ? new Date(payment.createdAt).toLocaleDateString(intlLocale)
                : "—"}
            </span>
          </div>

          <div className="flex items-center justify-between pb-2.5 pt-3">
            <span className="text-[13px] font-bold text-arena-text">
              {t("details.total")}
            </span>
            <span
              className={cn(
                "text-[16px] font-bold",
                isSettledPaymentStatus(status)
                  ? "text-arena-primary"
                  : "text-arena-warning",
              )}
            >
              {formattedCurrency}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
