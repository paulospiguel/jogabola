"use client";

import { Wallet } from "lucide-react";
import Link from "next/link";
import { JbAvatar } from "@/components/arena/avatar";
import { ArenaEmptyState } from "@/components/arena/empty-state";
import {
  ArenaQueryError,
  deriveQueryViewState,
} from "@/components/arena/query-state";
import { LoadingStatus } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { PAYMENT_OVERVIEW_STATUS } from "@/constants/payments";
import type { Payment } from "@/hooks/use-payments";
import { cn } from "@/lib/utils";
import type {
  PaymentsFilter,
  PaymentsSectionState,
} from "../_hooks/use-payments-page-state";

type TranslationFn = (
  key: string,
  values?: Record<string, string | number | Date>,
) => string;

interface PaymentsStatusCounts {
  validating: number;
  pending: number;
  confirmed: number;
}

interface PaymentsListTabProps {
  activeFilter: PaymentsFilter;
  badgeT: TranslationFn;
  filteredPayments: Payment[];
  onSelectProofPayment: (payment: Payment) => void;
  paymentsState: PaymentsSectionState;
  setActiveFilter: (filter: PaymentsFilter) => void;
  statusCounts: PaymentsStatusCounts;
  t: TranslationFn;
}

function PaymentsListSkeleton() {
  return (
    <>
      <LoadingStatus className="flex justify-center" />
      <div className="space-y-3" aria-hidden="true">
        {[0, 1, 2, 3].map(i => (
          <div
            key={`payment-skeleton-${i}`}
            className="flex items-center gap-3 rounded-2xl border border-arena-border bg-arena-surface p-3.5"
          >
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3.5 w-1/2 rounded-full" />
              <Skeleton className="h-3 w-1/3 rounded-full" />
            </div>
            <Skeleton className="h-8 w-16 shrink-0 rounded-xl" />
          </div>
        ))}
      </div>
    </>
  );
}

function ValidatingPaymentRow({
  payment,
  onSelectProofPayment,
  t,
}: {
  payment: Payment;
  onSelectProofPayment: (payment: Payment) => void;
  t: TranslationFn;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-arena-border border-l-4 border-l-arena-primary bg-arena-surface px-3.5 py-3 shadow-xs">
      <Link
        href={`/arena/payments/${payment.id}`}
        className="press flex min-w-0 flex-1 items-center gap-3"
      >
        <JbAvatar
          id={payment.player.id}
          name={payment.player.name}
          size={38}
          verified={payment.player.isVerified}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-arena-text">
            {payment.player.name}
          </p>
          <p className="mt-0.5 truncate text-xs text-arena-text-sec">
            {payment.event.title} · {t(`methods.${payment.method}`)}
          </p>
        </div>
      </Link>

      <div className="flex shrink-0 items-center gap-2.5">
        <strong className="whitespace-nowrap text-sm font-bold tabular-nums text-arena-text">
          {payment.amount}
        </strong>
        <button
          type="button"
          onClick={() => onSelectProofPayment(payment)}
          className="press inline-flex min-h-10 items-center justify-center rounded-xl bg-arena-primary px-3.5 text-xs font-bold text-arena-on-primary transition-opacity hover:opacity-95"
        >
          {t("actions.validate")}
        </button>
      </div>
    </div>
  );
}

function StandardPaymentRow({
  payment,
  badgeT,
}: {
  payment: Payment;
  badgeT: TranslationFn;
}) {
  const isConfirmed = payment.status === PAYMENT_OVERVIEW_STATUS.CONFIRMED;
  const isRefused = payment.status === PAYMENT_OVERVIEW_STATUS.REFUSED;

  const badgeLabel = isConfirmed
    ? badgeT("confirmed")
    : isRefused
      ? badgeT("refused")
      : badgeT("pending");

  const badgeStyle = isConfirmed
    ? "bg-arena-primary/15 text-arena-primary"
    : isRefused
      ? "bg-arena-danger/15 text-arena-danger"
      : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300";

  return (
    <Link
      href={`/arena/payments/${payment.id}`}
      className="press flex items-center gap-3 rounded-2xl border border-arena-border bg-arena-surface px-3.5 py-3 shadow-xs transition-colors hover:border-arena-primary/50"
    >
      <JbAvatar
        id={payment.player.id}
        name={payment.player.name}
        size={38}
        verified={payment.player.isVerified}
      />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-arena-text">
          {payment.player.name}
        </p>
        <p className="mt-0.5 truncate text-xs text-arena-text-sec">
          {payment.event.title}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <strong className="whitespace-nowrap text-sm font-bold tabular-nums text-arena-text">
          {payment.amount}
        </strong>
        <span
          className={cn(
            "inline-flex min-w-[68px] items-center justify-center rounded-full px-2.5 py-1 text-xs font-bold leading-none",
            badgeStyle,
          )}
        >
          {badgeLabel}
        </span>
      </div>
    </Link>
  );
}

export function PaymentsListTab({
  activeFilter,
  badgeT,
  filteredPayments,
  onSelectProofPayment,
  paymentsState,
  setActiveFilter,
  statusCounts,
  t,
}: PaymentsListTabProps) {
  const paymentsViewState = deriveQueryViewState({
    hasData: paymentsState.payments.length > 0,
    isInitialLoading: paymentsState.isInitialLoading,
    isFetching: paymentsState.isFetching,
    error: paymentsState.error,
  });

  const refusedCount = paymentsState.payments.filter(
    p => p.status === PAYMENT_OVERVIEW_STATUS.REFUSED,
  ).length;

  const filterPills: { key: PaymentsFilter; label: string }[] = [
    { key: "all", label: t("filters.all") },
    {
      key: PAYMENT_OVERVIEW_STATUS.VALIDATING,
      label: `${t("filters.validating")} (${statusCounts.validating})`,
    },
    {
      key: PAYMENT_OVERVIEW_STATUS.PENDING,
      label: `${t("filters.pending")} (${statusCounts.pending})`,
    },
    {
      key: PAYMENT_OVERVIEW_STATUS.CONFIRMED,
      label: `${t("filters.confirmed")} (${statusCounts.confirmed})`,
    },
    ...(refusedCount > 0
      ? [
          {
            key: PAYMENT_OVERVIEW_STATUS.REFUSED as PaymentsFilter,
            label: `${t("filters.refused")} (${refusedCount})`,
          },
        ]
      : []),
  ];

  const validatingPayments = filteredPayments.filter(
    p => p.status === PAYMENT_OVERVIEW_STATUS.VALIDATING,
  );
  const otherPayments = filteredPayments.filter(
    p => p.status !== PAYMENT_OVERVIEW_STATUS.VALIDATING,
  );

  return (
    <div className="space-y-4">
      <fieldset
        aria-label={t("title")}
        className="flex items-center gap-1 overflow-x-auto border-0 p-0 pb-1 scrollbar-none sm:gap-1.5"
      >
        {filterPills.map(pill => {
          const active = activeFilter === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              onClick={() => setActiveFilter(pill.key)}
              aria-pressed={active}
              className={cn(
                "press inline-flex min-h-10 shrink-0 items-center rounded-full px-2.5 text-xs font-bold transition-colors sm:px-3.5",
                active
                  ? "bg-arena-primary text-arena-on-primary"
                  : "bg-arena-surface-el text-arena-text-sec hover:text-arena-text",
              )}
            >
              {pill.label}
            </button>
          );
        })}
      </fieldset>

      {paymentsViewState.status === "loading" ? (
        <PaymentsListSkeleton />
      ) : paymentsViewState.status === "error" ? (
        <ArenaQueryError
          title={t("empty.errorTitle")}
          description={t("empty.errorDescription")}
          retryLabel={t("actions.retry")}
          onRetry={paymentsState.refetch}
          isRetrying={paymentsState.isFetching}
        />
      ) : filteredPayments.length === 0 ? (
        <ArenaEmptyState
          icon={Wallet}
          title={t("noPayments")}
          description={t("noPaymentsSub")}
        />
      ) : (
        <div className="space-y-5">
          {validatingPayments.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-arena-text-muted">
                {t("sections.toValidate")} · {validatingPayments.length}
              </h2>
              <div className="space-y-2.5">
                {validatingPayments.map(payment => (
                  <ValidatingPaymentRow
                    key={payment.id}
                    payment={payment}
                    onSelectProofPayment={onSelectProofPayment}
                    t={t}
                  />
                ))}
              </div>
            </section>
          )}

          {otherPayments.length > 0 && (
            <section className="space-y-2.5">
              {validatingPayments.length > 0 && activeFilter === "all" && (
                <h2 className="text-xs font-bold uppercase tracking-wider text-arena-text-muted">
                  {t("sections.pendingAndPaid")}
                </h2>
              )}
              <div className="space-y-2.5">
                {otherPayments.map(payment => (
                  <StandardPaymentRow
                    key={payment.id}
                    payment={payment}
                    badgeT={badgeT}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
