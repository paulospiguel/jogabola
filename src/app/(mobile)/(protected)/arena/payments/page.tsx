"use client";

import { Settings } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { PaymentSettingsSheet } from "@/components/arena/payment-settings-sheet";
import { ProofReviewSheet } from "@/components/arena/proof-review-sheet";
import { deriveQueryViewState } from "@/components/arena/query-state";
import {
  LoadingAnnouncement,
  LoadingStatus,
} from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { PaymentMethodsTab } from "./_components/payment-methods-tab";
import { PaymentsListTab } from "./_components/payments-list-tab";
import { usePaymentsPageState } from "./_hooks/use-payments-page-state";

export default function PaymentsPage() {
  const t = useTranslations("arenaPayments");
  const tCommon = useTranslations("common");
  const format = useFormatter();
  const badgeT = useTranslations("arenaBadges");
  const {
    activeFilter,
    activeTab,
    activeTeamId,
    filteredPayments,
    paymentsState,
    selectedProofPayment,
    setActiveFilter,
    setActiveTab,
    setSelectedProofPayment,
    setShowSettings,
    settingsState,
    showSettings,
    statusCounts,
    totals,
  } = usePaymentsPageState();

  const paymentsViewState = deriveQueryViewState({
    hasData: paymentsState.payments.length > 0,
    isInitialLoading: paymentsState.isInitialLoading,
    isFetching: paymentsState.isFetching,
    error: paymentsState.error,
  });
  const metricsReady =
    paymentsViewState.status === "empty" ||
    paymentsViewState.status === "success";

  const progressPercent =
    totals.expected > 0
      ? Math.min(100, Math.round((totals.received / totals.expected) * 100))
      : 0;

  return (
    <div className="jb-page">
      <div className="jb-page-inner mx-auto max-w-2xl space-y-5 pb-24 lg:max-w-3xl">
        {/* Header */}
        <header className="space-y-3">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h1 className="jb-title uppercase tracking-tight">{t("title")}</h1>
            {paymentsViewState.status === "success" &&
              paymentsViewState.isRefreshing && (
                <LoadingStatus label={tCommon("updating")} />
              )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <fieldset
              aria-label={t("title")}
              className="inline-flex min-h-11 items-center gap-1 rounded-full bg-arena-surface-el p-1"
            >
              <button
                type="button"
                aria-pressed={activeTab === "payments"}
                onClick={() => setActiveTab("payments")}
                className={cn(
                  "press inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors",
                  activeTab === "payments"
                    ? "bg-arena-text text-arena-bg dark:bg-arena-primary dark:text-arena-on-primary"
                    : "text-arena-text-sec hover:text-arena-text",
                )}
              >
                {t("tabs.payments")}
              </button>
              <button
                type="button"
                aria-pressed={activeTab === "methods"}
                onClick={() => setActiveTab("methods")}
                className={cn(
                  "press inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors",
                  activeTab === "methods"
                    ? "bg-arena-text text-arena-bg dark:bg-arena-primary dark:text-arena-on-primary"
                    : "text-arena-text-sec hover:text-arena-text",
                )}
              >
                {t("tabs.methods")}
              </button>
            </fieldset>

            {activeTeamId && (
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-arena-border bg-arena-surface px-3.5 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary"
              >
                <Settings size={14} strokeWidth={2} aria-hidden="true" />
                <span>{t("actions.configureShort")}</span>
              </button>
            )}
          </div>
        </header>

        {/* Midnight Financial Summary Card */}
        <section className="space-y-3 rounded-2xl bg-arena-text p-4 text-arena-bg shadow-sm dark:bg-arena-surface-el dark:text-arena-text">
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-75">
            {t("summary.eyebrow")}
          </p>

          {metricsReady ? (
            <>
              <div className="flex flex-wrap items-baseline gap-2">
                <strong className="jb-font-esports text-3xl font-bold leading-none tabular-nums sm:text-4xl">
                  {format.number(totals.received, {
                    style: "currency",
                    currency: "EUR",
                  })}
                </strong>
                <span className="text-xs font-medium opacity-80">
                  /{" "}
                  {format.number(totals.expected, {
                    style: "currency",
                    currency: "EUR",
                  })}{" "}
                  {t("stats.received")}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-arena-bg/20 dark:bg-arena-surface">
                <div
                  className="h-full rounded-full bg-arena-primary transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <p className="text-xs font-medium opacity-90">
                <span>
                  {t("summary.toValidateCount", {
                    count: statusCounts.validating,
                  })}
                </span>
                <span className="mx-1.5 opacity-60">·</span>
                <span>
                  {t("summary.pendingCount", {
                    count: statusCounts.pending,
                  })}
                </span>
                <span className="mx-1.5 opacity-60">·</span>
                <span>
                  {t("summary.paidCount", {
                    count: statusCounts.confirmed,
                  })}
                </span>
              </p>
            </>
          ) : paymentsViewState.status === "loading" ? (
            <div className="space-y-3">
              <LoadingAnnouncement />
              <Skeleton className="h-9 w-44 rounded-lg bg-arena-bg/20" />
              <Skeleton className="h-2 w-full rounded-full bg-arena-bg/20" />
              <Skeleton className="h-4 w-56 rounded bg-arena-bg/20" />
            </div>
          ) : (
            <p className="jb-font-esports text-3xl font-bold leading-none opacity-60">
              —
            </p>
          )}
        </section>

        {/* Active Tab Content */}
        {activeTab === "methods" ? (
          <section className="rounded-2xl border border-arena-border bg-arena-surface p-4 sm:p-5">
            <PaymentMethodsTab
              onConfigure={() => setShowSettings(true)}
              settings={settingsState.settings}
              t={t}
            />
          </section>
        ) : (
          <PaymentsListTab
            activeFilter={activeFilter}
            badgeT={badgeT}
            filteredPayments={filteredPayments}
            onSelectProofPayment={setSelectedProofPayment}
            paymentsState={paymentsState}
            setActiveFilter={setActiveFilter}
            statusCounts={statusCounts}
            t={t}
          />
        )}
      </div>

      {selectedProofPayment && (
        <ProofReviewSheet
          payment={selectedProofPayment}
          onClose={() => setSelectedProofPayment(null)}
          onSuccess={() => {
            paymentsState.refetch();
          }}
        />
      )}

      {showSettings && activeTeamId && (
        <PaymentSettingsSheet
          teamId={activeTeamId}
          initial={
            settingsState.settings
              ? {
                  stripeEnabled: settingsState.settings.stripeEnabled,
                  mbwayEnabled: settingsState.settings.mbwayEnabled,
                  mbwayPhone: settingsState.settings.mbwayPhone ?? undefined,
                  mbwayName: settingsState.settings.mbwayName ?? undefined,
                  cashEnabled: settingsState.settings.cashEnabled,
                  cashInstructions:
                    settingsState.settings.cashInstructions ?? undefined,
                  transferEnabled: settingsState.settings.transferEnabled,
                  transferIban:
                    settingsState.settings.transferIban ?? undefined,
                  transferName:
                    settingsState.settings.transferName ?? undefined,
                  payoutReconfigureRequired:
                    settingsState.settings.payoutReconfigureRequired,
                }
              : undefined
          }
          onClose={() => setShowSettings(false)}
          onSaved={() => {
            settingsState.refetch();
          }}
        />
      )}
    </div>
  );
}
