import { Check, Clock, RotateCcw, X } from "lucide-react";
import type { useTranslations } from "next-intl";
import { PAYMENT_STATUS } from "@/constants/payments";

export function formatMethod(
  method: string,
  t: ReturnType<typeof useTranslations<"paymentResult">>,
) {
  if (method === "mbway") return t("methods.mbway");
  if (method === "cash") return t("methods.cash");
  if (method === "stripe") return t("methods.stripe");
  if (method === "unselected") return t("methods.unselected");
  if (method === "transfer") return t("methods.transfer");
  return t("methods.unknown");
}

export function formatCurrency(
  amountCents: number,
  currency: string,
  intlLocale: string,
) {
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: currency || "EUR",
  }).format(amountCents / 100);
}

type StatusConfig = {
  Icon: typeof Check | typeof Clock | typeof X;
  iconBg: string;
  iconColor: string;
  iconBorder: string;
  titleKey:
    | "refundTitle"
    | "creditTitle"
    | "paid.title"
    | "paid_unverified.title"
    | "failed.title"
    | "rejected.title"
    | "pending.title";
  captionKey:
    | "refundCaption"
    | "creditCaption"
    | "paid.caption"
    | "paid_unverified.caption"
    | "failed.caption"
    | "rejected.caption"
    | "pending.caption";
};

export function getStatusConfig(status: string): StatusConfig {
  switch (status) {
    case PAYMENT_STATUS.REFUNDED:
    case PAYMENT_STATUS.CREDITED:
      return {
        Icon: RotateCcw,
        iconBg: "bg-arena-info/10",
        iconColor: "text-arena-info",
        iconBorder: "border-arena-info/30",
        titleKey:
          status === PAYMENT_STATUS.REFUNDED ? "refundTitle" : "creditTitle",
        captionKey:
          status === PAYMENT_STATUS.REFUNDED
            ? "refundCaption"
            : "creditCaption",
      };
    case PAYMENT_STATUS.PAID:
    case PAYMENT_STATUS.APPROVED:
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
      return {
        Icon: X,
        iconBg: "bg-arena-danger/15",
        iconColor: "text-arena-danger",
        iconBorder: "border-arena-danger/30",
        titleKey:
          status === PAYMENT_STATUS.REJECTED
            ? "rejected.title"
            : "failed.title",
        captionKey:
          status === PAYMENT_STATUS.REJECTED
            ? "rejected.caption"
            : "failed.caption",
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
