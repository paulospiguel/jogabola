import { PAYMENT_OVERVIEW_STATUS, PAYMENT_STATUS } from "@/constants/payments";

export function isSettledPaymentStatus(
  status: string | null | undefined,
): boolean {
  return status === PAYMENT_STATUS.APPROVED || status === PAYMENT_STATUS.PAID;
}

export function isReviewPaymentStatus(
  status: string | null | undefined,
): boolean {
  return (
    status === PAYMENT_STATUS.PAID_UNVERIFIED ||
    status === PAYMENT_STATUS.REVIEW_REQUIRED
  );
}

export const TERMINAL_PAYMENT_STATUSES = [
  PAYMENT_STATUS.APPROVED,
  PAYMENT_STATUS.PAID,
  PAYMENT_STATUS.REFUNDED,
  PAYMENT_STATUS.CREDITED,
] as const;

export function isTerminalPaymentStatus(
  status: string | null | undefined,
): boolean {
  return (
    status === PAYMENT_STATUS.APPROVED ||
    status === PAYMENT_STATUS.PAID ||
    status === PAYMENT_STATUS.REFUNDED ||
    status === PAYMENT_STATUS.CREDITED
  );
}

export function paymentStatusPriority(
  status: string | null | undefined,
): number {
  switch (status) {
    case PAYMENT_STATUS.APPROVED:
    case PAYMENT_STATUS.PAID:
      return 4;
    case PAYMENT_STATUS.PAID_UNVERIFIED:
    case PAYMENT_STATUS.REVIEW_REQUIRED:
      return 3;
    case PAYMENT_STATUS.PENDING:
      return 2;
    case PAYMENT_STATUS.REJECTED:
    case PAYMENT_STATUS.FAILED:
      return 1;
    case PAYMENT_STATUS.CREDITED:
    case PAYMENT_STATUS.REFUNDED:
      return 0;
    default:
      return -1;
  }
}

export function toUiPaymentStatus(status: string) {
  switch (status) {
    case PAYMENT_STATUS.PAID_UNVERIFIED:
    case PAYMENT_STATUS.REVIEW_REQUIRED:
      return PAYMENT_OVERVIEW_STATUS.VALIDATING;
    case PAYMENT_STATUS.APPROVED:
    case PAYMENT_STATUS.PAID:
      return PAYMENT_OVERVIEW_STATUS.CONFIRMED;
    case PAYMENT_STATUS.REJECTED:
    case PAYMENT_STATUS.FAILED:
      return PAYMENT_OVERVIEW_STATUS.REFUSED;
    case PAYMENT_STATUS.REFUNDED:
      return PAYMENT_OVERVIEW_STATUS.REFUNDED;
    case PAYMENT_STATUS.CREDITED:
      return PAYMENT_OVERVIEW_STATUS.CREDITED;
    case PAYMENT_STATUS.PENDING:
      return PAYMENT_OVERVIEW_STATUS.PENDING;
    default:
      return status;
  }
}

export type PaymentErrorTranslationKey =
  | "errors.unauthorized"
  | "errors.forbidden"
  | "errors.notFound"
  | "loadError";

/** Maps server payment error codes to `paymentResult` i18n keys. */
export function getPaymentErrorTranslationKey(
  error: unknown,
): PaymentErrorTranslationKey {
  const code = error instanceof Error ? error.message : String(error ?? "");
  if (code === "UNAUTHORIZED") return "errors.unauthorized";
  if (code === "FORBIDDEN") return "errors.forbidden";
  if (
    code === "PAYMENT_NOT_FOUND" ||
    code === "NOT_FOUND" ||
    code === "Pagamento não encontrado"
  ) {
    return "errors.notFound";
  }
  return "loadError";
}

const INTL_LOCALE_BY_LANG: Record<string, string> = {
  pt: "pt-PT",
  en: "en-GB",
  es: "es-ES",
  fr: "fr-FR",
};

/** Resolves a regional Intl locale tag from the active next-intl language code. */
export function resolvePaymentIntlLocale(locale: string): string {
  return INTL_LOCALE_BY_LANG[locale] ?? locale;
}
