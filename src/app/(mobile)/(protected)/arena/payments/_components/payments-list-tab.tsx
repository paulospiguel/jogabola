import { ChevronRight, FileText, Wallet } from "lucide-react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { JbAvatar } from "@/components/arena/avatar";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import {
  ArenaQueryError,
  deriveQueryViewState,
} from "@/components/arena/query-state";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  PAYMENT_OVERVIEW_STATUS,
  type PaymentOverviewStatus,
} from "@/constants/payments";
import type { Payment } from "@/hooks/use-payments";
import { cn, formatRelativeTime } from "@/lib/utils";
import type {
  PaymentsFilter,
  PaymentsSectionState,
} from "../_hooks/use-payments-page-state";

type TranslationFn = (
  key: string,
  values?: Record<string, string | number | Date>,
) => string;

interface PaymentsListTabProps {
  activeFilter: PaymentsFilter;
  badgeT: TranslationFn;
  filteredPayments: Payment[];
  onSelectProofPayment: (payment: Payment) => void;
  paymentsState: PaymentsSectionState;
  setActiveFilter: (filter: PaymentsFilter) => void;
  t: TranslationFn;
}

const PAYMENT_FILTERS = [
  "all",
  PAYMENT_OVERVIEW_STATUS.VALIDATING,
  PAYMENT_OVERVIEW_STATUS.PENDING,
  PAYMENT_OVERVIEW_STATUS.CONFIRMED,
  PAYMENT_OVERVIEW_STATUS.REFUSED,
] as const;

function getFilterLabel(
  filter: "all" | PaymentOverviewStatus,
  t: TranslationFn,
) {
  if (filter === "all") {
    return t("filters.all");
  }
  if (filter === PAYMENT_OVERVIEW_STATUS.VALIDATING) {
    return t("filters.validating");
  }
  if (filter === PAYMENT_OVERVIEW_STATUS.PENDING) {
    return t("filters.pending");
  }
  if (filter === PAYMENT_OVERVIEW_STATUS.CONFIRMED) {
    return t("filters.confirmed");
  }

  return t("filters.overdue");
}

function PaymentStatusBadge({
  active,
  children,
  tone,
}: {
  active: boolean;
  children: string;
  tone: "success" | "warning" | "danger";
}) {
  if (!active) {
    return null;
  }

  return (
    <span
      className={cn(
        "rounded-full border px-2 py-0.5 text-[10px] font-black uppercase tracking-wider",
        tone === "success" &&
          "border-arena-success/35 bg-arena-success/15 text-arena-success",
        tone === "warning" &&
          "border-arena-warning/35 bg-arena-warning/15 text-arena-warning",
        tone === "danger" &&
          "border-arena-danger/35 bg-arena-danger/15 text-arena-danger",
      )}
    >
      {children}
    </span>
  );
}

/**
 * Structural loading placeholder for the payments list's initial fetch.
 * Mirrors `EventsListSkeleton`'s `animate-pulse` + `bg-arena-surface-el`
 * convention (established in Task 3/4) so every skeleton in the app reads
 * as one visual language.
 */
function PaymentsListSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {[0, 1, 2].map(i => (
        <div
          key={`payment-skeleton-${i}`}
          className="jb-card flex items-center gap-3 p-3.5"
        >
          <div className="size-10 shrink-0 animate-pulse rounded-full bg-arena-surface-el" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3.5 w-1/2 animate-pulse rounded-full bg-arena-surface-el" />
            <div className="h-3 w-1/3 animate-pulse rounded-full bg-arena-surface-el" />
          </div>
          <div className="h-4 w-14 shrink-0 animate-pulse rounded-full bg-arena-surface-el" />
        </div>
      ))}
    </div>
  );
}

export function PaymentsListTab({
  activeFilter,
  badgeT,
  filteredPayments,
  onSelectProofPayment,
  paymentsState,
  setActiveFilter,
  t,
}: PaymentsListTabProps) {
  const locale = useLocale();
  const paymentsViewState = deriveQueryViewState({
    hasData: paymentsState.payments.length > 0,
    isInitialLoading: paymentsState.isInitialLoading,
    isFetching: paymentsState.isFetching,
    error: paymentsState.error,
  });

  return (
    <>
      <div className="overflow-x-auto pb-3 scrollbar-none w-full">
        <ButtonGroup className="!flex border border-arena-border rounded-[10px] p-[3px] bg-arena-surface min-w-max w-full">
          {PAYMENT_FILTERS.map(filter => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={cn(
                "press flex-1 text-center py-2 px-3 text-[11px] font-bold tracking-wide rounded-[8px] transition-all cursor-pointer whitespace-nowrap",
                activeFilter === filter
                  ? "bg-arena-primary text-arena-bg font-extrabold"
                  : "text-arena-text-sec hover:text-arena-text",
              )}
            >
              {getFilterLabel(filter, t)}
            </button>
          ))}
        </ButtonGroup>
      </div>

      {filteredPayments.length > 0 && (
        <p className="mb-3 rounded-xl border border-arena-border/70 bg-arena-surface/50 px-3 py-2 text-[11px] leading-relaxed text-arena-text-sec">
          {t("riskLegend")}
        </p>
      )}

      <div className="grid gap-3 mt-2 sm:grid-cols-2 lg:grid-cols-3">
        {paymentsViewState.status === "loading" ? (
          <div className="sm:col-span-2 lg:col-span-3">
            <PaymentsListSkeleton />
          </div>
        ) : paymentsViewState.status === "error" ? (
          <div className="sm:col-span-2 lg:col-span-3">
            <ArenaQueryError
              title={t("empty.errorTitle")}
              description={t("empty.errorDescription")}
              retryLabel={t("actions.retry")}
              onRetry={paymentsState.refetch}
              isRetrying={paymentsState.isFetching}
            />
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="sm:col-span-2 lg:col-span-3">
            <ArenaEmptyState
              icon={Wallet}
              title={t("noPayments")}
              description={t("noPaymentsSub")}
            />
          </div>
        ) : (
          filteredPayments.map(payment => {
            const isValidating =
              payment.status === PAYMENT_OVERVIEW_STATUS.VALIDATING;
            const isConfirmed =
              payment.status === PAYMENT_OVERVIEW_STATUS.CONFIRMED;
            const isPending =
              payment.status === PAYMENT_OVERVIEW_STATUS.PENDING;
            const isRefused =
              payment.status === PAYMENT_OVERVIEW_STATUS.REFUSED;
            const tierCls = isConfirmed
              ? "jb-tier-success"
              : isValidating
                ? "jb-tier-warning"
                : "jb-tier-danger";

            return (
              <div
                key={payment.id}
                className={cn(
                  "jb-tier-card group relative flex flex-col justify-between overflow-hidden p-4",
                  tierCls,
                )}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <JbAvatar
                      id={payment.player.id}
                      name={payment.player.name}
                      size={40}
                      verified={payment.player.isVerified}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="jb-font-esports truncate text-sm font-extrabold text-arena-text">
                          {payment.player.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-arena-text-muted truncate mt-0.5">
                        {t(`methods.${payment.method}`)} · {payment.event.title}
                      </p>
                    </div>

                    <div className="text-right">
                      <strong className="jb-stat-value text-lg text-arena-primary">
                        {payment.amount}
                      </strong>
                      <p className="text-[10px] text-arena-text-muted mt-0.5">
                        {t("ago", {
                          time: formatRelativeTime(payment.date, locale),
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 items-center justify-between border-t border-arena-border/30 pt-3">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <PaymentStatusBadge active={isConfirmed} tone="success">
                        {badgeT("confirmed")}
                      </PaymentStatusBadge>
                      <PaymentStatusBadge active={isValidating} tone="warning">
                        {badgeT("validating")}
                      </PaymentStatusBadge>
                      <PaymentStatusBadge active={isPending} tone="danger">
                        {badgeT("pending")}
                      </PaymentStatusBadge>
                      <PaymentStatusBadge active={isRefused} tone="danger">
                        {badgeT("refused")}
                      </PaymentStatusBadge>

                      <span
                        title={
                          payment.score === "low"
                            ? t("riskTooltip.low")
                            : payment.score === "medium"
                              ? t("riskTooltip.medium")
                              : t("riskTooltip.high")
                        }
                        className={cn(
                          "cursor-help rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider border",
                          payment.score === "low"
                            ? "bg-arena-success/10 border-arena-success/30 text-arena-success"
                            : payment.score === "medium"
                              ? "bg-arena-warning/10 border-arena-warning/30 text-arena-warning"
                              : "bg-arena-danger/10 border-arena-danger/30 text-arena-danger",
                        )}
                      >
                        {payment.score === "low"
                          ? badgeT("low")
                          : payment.score === "medium"
                            ? badgeT("medium")
                            : badgeT("high")}
                      </span>
                    </div>

                    {isValidating ? (
                      <button
                        type="button"
                        onClick={event => {
                          event.preventDefault();
                          event.stopPropagation();
                          onSelectProofPayment(payment);
                        }}
                        className="press flex items-center gap-1 rounded-lg border border-arena-primary/30 bg-arena-primary/5 px-2.5 py-1 text-[10px] font-bold text-arena-primary transition-all hover:bg-arena-primary/15"
                      >
                        <FileText size={11} />
                        {t("verifyProof")}
                      </button>
                    ) : (
                      <Link
                        href={`/arena/payments/${payment.id}`}
                        className="press flex items-center gap-0.5 text-[10px] font-bold text-arena-text-sec hover:text-arena-primary"
                      >
                        {t("viewDetail")}
                        <ChevronRight size={10} />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
