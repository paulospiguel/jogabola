"use client";

import { AlertTriangle, CheckCircle2, CreditCard } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { openBillingPortal, startCheckout } from "@/actions/billing.actions";
import { Button } from "@/components/ui/button";
import { PLAN_LIMITS, PLAN_PRICING, type PlanTier } from "@/constants/plans";
import { cn } from "@/lib/utils";

type Interval = "month" | "year";
type PaidTier = "basic" | "amateur" | "pro";
const PAID_TIERS: PaidTier[] = ["basic", "amateur", "pro"];

interface BillingViewProps {
  configured: boolean;
  available: Record<string, Record<Interval, boolean>>;
  currentTier: PlanTier;
  subscription: {
    status: string;
    interval: Interval;
    planTier: string;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
  } | null;
}

export function BillingView({
  configured,
  available,
  currentTier,
  subscription,
}: BillingViewProps) {
  const t = useTranslations("billingPage");
  const tp = useTranslations("pricingPage");
  const format = useFormatter();
  const [interval, setInterval] = useState<Interval>("year");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const hasSubscription =
    subscription !== null &&
    ["active", "trialing", "past_due"].includes(subscription.status);

  function go(
    action: () => Promise<
      | { success: true; data: { url: string } }
      | { success: false; error: { code: string } }
    >,
  ) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.success) {
        window.location.href = result.data.url;
        return;
      }
      const known = [
        "BILLING_NOT_CONFIGURED",
        "PRICE_NOT_CONFIGURED",
        "ALREADY_SUBSCRIBED",
        "NO_CUSTOMER",
        "UNAUTHORIZED",
      ];
      setError(
        known.includes(result.error.code)
          ? t(`errors.${result.error.code}`)
          : t("errors.GENERIC"),
      );
    });
  }

  const euro = (value: number) =>
    format.number(value, { style: "currency", currency: "EUR" });

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-sora text-2xl font-extrabold text-arena-text">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-arena-text-sec">{t("subtitle")}</p>
      </header>

      {!configured && (
        <div className="flex items-start gap-3 rounded-2xl border border-arena-warning/40 bg-arena-warning/10 p-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-arena-warning" />
          <div>
            <p className="text-sm font-extrabold text-arena-text">
              {t("notConfigured.title")}
            </p>
            <p className="mt-1 text-sm text-arena-text-sec">
              {t("notConfigured.description")}
            </p>
          </div>
        </div>
      )}

      <section className="rounded-2xl border border-arena-border bg-arena-surface p-4">
        <p className="text-xs font-extrabold tracking-widest text-arena-text-muted uppercase">
          {t("current.label")}
        </p>
        <p className="mt-1 font-sora text-xl font-extrabold text-arena-text">
          {tp(`plans.${currentTier}.name`)}
        </p>
        {subscription && hasSubscription && (
          <div className="mt-2 space-y-1 text-sm text-arena-text-sec">
            {subscription.status === "past_due" && (
              <p className="font-bold text-arena-warning">
                {t("current.pastDue")}
              </p>
            )}
            {subscription.currentPeriodEnd && (
              <p>
                {t(
                  subscription.cancelAtPeriodEnd
                    ? "current.endsOn"
                    : "current.renewsOn",
                  {
                    date: format.dateTime(
                      new Date(subscription.currentPeriodEnd),
                      { dateStyle: "long" },
                    ),
                  },
                )}
              </p>
            )}
            <p>{t(`interval.${subscription.interval}`)}</p>
          </div>
        )}
        {hasSubscription && (
          <Button
            type="button"
            disabled={!configured || pending}
            onClick={() => go(() => openBillingPortal({}))}
            className="press mt-4 min-h-11 w-full rounded-full font-extrabold"
          >
            <CreditCard className="mr-2 size-4" />
            {t("manage")}
          </Button>
        )}
        {hasSubscription && (
          <p className="mt-2 text-xs text-arena-text-muted">
            {t("manageHint")}
          </p>
        )}
      </section>

      {!hasSubscription && (
        <section className="space-y-3">
          <div className="inline-flex items-center gap-1 rounded-full border border-arena-border bg-arena-surface p-1">
            {(["month", "year"] as const).map(value => (
              <button
                key={value}
                type="button"
                aria-pressed={interval === value}
                onClick={() => setInterval(value)}
                className={cn(
                  "press min-h-10 rounded-full px-4 text-sm font-extrabold",
                  interval === value
                    ? "bg-arena-primary text-arena-on-primary"
                    : "text-arena-text-sec",
                )}
              >
                {t(`interval.${value}`)}
              </button>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {PAID_TIERS.map(tier => {
              const pricing = PLAN_PRICING[tier];
              const limits = PLAN_LIMITS[tier];
              const monthly =
                interval === "year"
                  ? pricing.annualMonthlyEur
                  : pricing.monthlyEur;
              const canBuy = configured && available[tier]?.[interval];
              return (
                <article
                  key={tier}
                  className={cn(
                    "flex flex-col rounded-2xl border bg-arena-surface p-4",
                    pricing.isFeatured
                      ? "border-arena-primary/50"
                      : "border-arena-border",
                  )}
                >
                  <h2 className="font-sora text-lg font-extrabold text-arena-text">
                    {tp(`plans.${tier}.name`)}
                  </h2>
                  <p className="mt-2 font-sora text-3xl font-extrabold text-arena-text tabular-nums">
                    {euro(monthly ?? 0)}
                    <span className="ml-1 text-xs font-semibold text-arena-text-muted">
                      {t("perMonth")}
                    </span>
                  </p>
                  {interval === "year" && monthly !== null && (
                    <p className="mt-1 text-xs text-arena-text-muted">
                      {t("billedYearly", { total: euro(monthly * 12) })}
                    </p>
                  )}
                  <ul className="mt-3 flex-1 space-y-1.5 text-sm text-arena-text-sec">
                    <li className="flex gap-2">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-arena-primary" />
                      {t("limits", {
                        teams: limits.maxTeams,
                        players: limits.maxPlayersPerTeam,
                        events: limits.maxEventsPerMonth,
                      })}
                    </li>
                    {limits.includesVirtualStaff && (
                      <li className="flex gap-2">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-arena-primary" />
                        {t("virtualStaff")}
                      </li>
                    )}
                  </ul>
                  <Button
                    type="button"
                    disabled={!canBuy || pending}
                    onClick={() => go(() => startCheckout({ tier, interval }))}
                    className="press mt-4 min-h-11 w-full rounded-full font-extrabold"
                  >
                    {canBuy ? t("subscribe") : t("unavailable")}
                  </Button>
                </article>
              );
            })}
          </div>
          <p className="text-xs text-arena-text-muted">{t("cardNote")}</p>
        </section>
      )}

      {error && (
        <p role="alert" className="text-sm font-bold text-arena-danger">
          {error}
        </p>
      )}
    </div>
  );
}
