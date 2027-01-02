"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Info,
  RefreshCw,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { openBillingPortal, startCheckout } from "@/actions/billing.actions";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";
import { PLAN_LIMITS, PLAN_PRICING, type PlanTier } from "@/constants/plans";
import { cn } from "@/lib/utils";

type Interval = "month" | "year";
type PaidTier = "basic" | "amateur" | "pro";
// Básico deixou de estar à venda; quem já o tem mantém os limites.
const PAID_TIERS: PaidTier[] = ["amateur", "pro"];
const KNOWN_ERRORS = [
  "BILLING_NOT_CONFIGURED",
  "PRICE_NOT_CONFIGURED",
  "ALREADY_SUBSCRIBED",
  "NO_CUSTOMER",
  "UNAUTHORIZED",
];

type ActionOutcome =
  | { success: true; data: { url: string } }
  | { success: false; error: { code: string } };

interface BillingViewProps {
  configured: boolean;
  available: Record<string, Record<Interval, boolean>>;
  currentTier: PlanTier;
  returnStatus: "success" | "cancelled" | null;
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
  returnStatus,
  subscription,
}: BillingViewProps) {
  const t = useTranslations("billingPage");
  const tp = useTranslations("pricingPage");
  const format = useFormatter();
  const router = useRouter();
  const [interval, setInterval] = useState<Interval>("year");
  const [error, setError] = useState<{ scope: string; message: string } | null>(
    null,
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const [banner, setBanner] = useState(returnStatus);

  const hasSubscription =
    subscription !== null &&
    ["active", "trialing", "past_due"].includes(subscription.status);

  // The webhook, not the checkout return, grants the plan. After a successful
  // checkout, refresh a few times until it arrives.
  useEffect(() => {
    if (returnStatus) window.history.replaceState(null, "", "/arena/billing");
    if (returnStatus !== "success" || hasSubscription) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      router.refresh();
      if (tries >= 6) window.clearInterval(timer);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [returnStatus, hasSubscription, router]);

  function go(scope: string, action: () => Promise<ActionOutcome>) {
    setError(null);
    setBusy(scope);
    startTransition(async () => {
      const result = await action();
      if (result.success) {
        window.location.href = result.data.url;
        return; // keep the pending state until the browser leaves
      }
      setBusy(null);
      setError({
        scope,
        message: KNOWN_ERRORS.includes(result.error.code)
          ? t(`errors.${result.error.code}`)
          : t("errors.GENERIC"),
      });
    });
  }

  const euro = (value: number) =>
    format.number(value, { style: "currency", currency: "EUR" });

  const savingsPercent = (tier: PaidTier) => {
    const p = PLAN_PRICING[tier];
    return Math.round(
      ((p.monthlyEur - p.annualMonthlyEur) / p.monthlyEur) * 100,
    );
  };
  const maxSavings = Math.max(...PAID_TIERS.map(savingsPercent));

  const bannerTone = {
    success: "border-arena-primary/40 bg-arena-primary/10",
    cancelled: "border-arena-border bg-arena-surface",
  } as const;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="jb-title uppercase tracking-tight">{t("title")}</h1>
        <p className="mt-1 max-w-2xl text-arena-body text-arena-text-sec">
          {t("subtitle")}
        </p>
      </header>

      {banner && (
        <div
          aria-live="polite"
          className={cn(
            "flex items-start gap-3 rounded-arena-card border p-4",
            bannerTone[banner],
          )}
        >
          {banner === "success" ? (
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-arena-primary" />
          ) : (
            <Info className="mt-0.5 size-5 shrink-0 text-arena-text-sec" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-arena-body font-extrabold text-arena-text">
              {t(`return.${banner}.title`)}
            </p>
            <p className="mt-1 text-arena-body text-arena-text-sec">
              {t(`return.${banner}.description`)}
            </p>
            {banner === "success" && !hasSubscription && (
              <Button
                type="button"
                variant="outline"
                onClick={() => router.refresh()}
                className="press mt-3 min-h-11 rounded-full font-extrabold"
              >
                <RefreshCw className="mr-2 size-4" />
                {t("return.refresh")}
              </Button>
            )}
          </div>
          <button
            type="button"
            aria-label={t("return.dismiss")}
            onClick={() => setBanner(null)}
            className="press -m-2 flex size-11 shrink-0 items-center justify-center rounded-full text-arena-text-muted hover:text-arena-text"
          >
            ×
          </button>
        </div>
      )}

      {!configured && (
        <div className="flex items-start gap-3 rounded-arena-card border border-arena-warning/40 bg-arena-warning/10 p-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-arena-warning" />
          <div>
            <p className="text-arena-body font-extrabold text-arena-text">
              {t("notConfigured.title")}
            </p>
            <p className="mt-1 text-arena-body text-arena-text-sec">
              {t("notConfigured.description")}
            </p>
          </div>
        </div>
      )}

      <div className="xl:grid xl:grid-cols-[20rem_minmax(0,1fr)] xl:items-start xl:gap-6">
        <section className="motion-safe:fill-mode-backwards motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-250 rounded-arena-card border border-arena-border bg-arena-surface p-4 xl:sticky xl:top-4">
          <p className="text-arena-meta font-extrabold tracking-widest text-arena-text-muted uppercase">
            {t("current.label")}
          </p>
          <p className="mt-1 font-display text-arena-heading font-extrabold text-arena-text">
            {tp(`plans.${currentTier}.name`)}
          </p>
          <p className="mt-1 text-arena-body text-arena-text-sec">
            {t("limits", {
              teams: PLAN_LIMITS[currentTier].maxTeams,
              players: PLAN_LIMITS[currentTier].maxPlayersPerTeam,
              events: PLAN_LIMITS[currentTier].maxEventsPerMonth,
            })}
          </p>
          {subscription && hasSubscription && (
            <div className="mt-3 space-y-1 text-arena-body text-arena-text-sec">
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
            <>
              <Button
                type="button"
                disabled={!configured || busy !== null}
                onClick={() => go("portal", () => openBillingPortal({}))}
                className="press mt-4 min-h-11 w-full rounded-full font-extrabold"
              >
                {busy === "portal" ? (
                  <Loader size="sm" className="mr-2" />
                ) : (
                  <CreditCard className="mr-2 size-4" />
                )}
                {t("manage")}
              </Button>
              <p className="mt-2 text-arena-meta text-arena-text-muted">
                {t("manageHint")}
              </p>
              <p aria-live="assertive" className="mt-2">
                {error?.scope === "portal" && (
                  <span className="text-arena-body font-bold text-arena-danger">
                    {error.message}
                  </span>
                )}
              </p>
            </>
          )}
        </section>

        {!hasSubscription && (
          <section className="mt-5 space-y-4 xl:mt-0">
            <div className="inline-flex items-center gap-1 rounded-full border border-arena-border bg-arena-surface p-1">
              {(["month", "year"] as const).map(value => {
                const active = interval === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setInterval(value)}
                    className={cn(
                      "press relative flex min-h-11 items-center gap-2 rounded-full px-4 text-arena-body font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-arena-primary",
                      active
                        ? "text-arena-on-primary"
                        : "text-arena-text-sec hover:text-arena-text",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="billing-interval-pill"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-arena-primary"
                      />
                    )}
                    <span className="relative z-10">
                      {t(`interval.${value}`)}
                    </span>
                    {value === "year" && (
                      <span className="relative z-10 rounded-full bg-arena-primary/15 px-1.5 py-0.5 text-arena-meta font-extrabold">
                        -{maxSavings}%
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {PAID_TIERS.map((tier, index) => {
                const pricing = PLAN_PRICING[tier];
                const limits = PLAN_LIMITS[tier];
                const monthly =
                  interval === "year"
                    ? pricing.annualMonthlyEur
                    : pricing.monthlyEur;
                const isCurrent = currentTier === tier;
                const canBuy = configured && available[tier]?.[interval];
                const isBusy = busy === tier;
                return (
                  <article
                    key={tier}
                    style={{ animationDelay: `${index * 50}ms` }}
                    className={cn(
                      "motion-safe:fill-mode-backwards motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-3 motion-safe:duration-250 flex min-w-0 flex-col rounded-arena-card border bg-arena-surface p-4",
                      pricing.isFeatured
                        ? "border-arena-primary/50"
                        : "border-arena-border",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-arena-section font-extrabold text-arena-text">
                        {tp(`plans.${tier}.name`)}
                      </h2>
                      {isCurrent && (
                        <span className="rounded-full bg-arena-primary/15 px-2 py-0.5 text-arena-meta font-extrabold text-arena-primary">
                          {t("currentBadge")}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 font-display text-arena-heading font-extrabold text-arena-text tabular-nums">
                      {euro(monthly)}
                      <span className="ml-1 text-arena-meta font-semibold text-arena-text-muted">
                        {t("perMonth")}
                      </span>
                    </p>
                    <p className="mt-1 min-h-4 text-arena-meta text-arena-text-muted">
                      {interval === "year"
                        ? t("billedYearly", {
                            total: euro(monthly * 12),
                            percent: savingsPercent(tier),
                          })
                        : ""}
                    </p>
                    <ul className="mt-3 flex-1 space-y-1.5 text-arena-body text-arena-text-sec">
                      <li>
                        <dl className="grid grid-cols-3 gap-1.5 text-center">
                          {(
                            [
                              ["teams", limits.maxTeams],
                              ["players", limits.maxPlayersPerTeam],
                              ["events", limits.maxEventsPerMonth],
                            ] as const
                          ).map(([key, value]) => (
                            <div
                              key={key}
                              className="min-w-0 rounded-arena-control border border-arena-border bg-arena-bg px-1 py-2"
                            >
                              <dd className="font-display text-arena-section font-extrabold text-arena-text tabular-nums">
                                {value}
                              </dd>
                              <dt
                                title={tp(`limits.${key}`)}
                                className="break-words text-arena-meta leading-tight text-arena-text-muted"
                              >
                                {t(`limitLabels.${key}`)}
                              </dt>
                            </div>
                          ))}
                        </dl>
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
                      disabled={!canBuy || isCurrent || busy !== null}
                      aria-busy={isBusy}
                      onClick={() =>
                        go(tier, () => startCheckout({ tier, interval }))
                      }
                      className="press mt-4 min-h-11 w-full rounded-full font-extrabold disabled:border disabled:border-arena-border disabled:bg-arena-bg disabled:text-arena-text-sec disabled:opacity-100"
                    >
                      {isBusy && <Loader size="sm" className="mr-2" />}
                      {isBusy
                        ? t("redirecting")
                        : isCurrent
                          ? t("currentBadge")
                          : canBuy
                            ? t("subscribe")
                            : t("comingSoon")}
                    </Button>
                    <p aria-live="assertive" className="mt-2 min-h-0">
                      {error?.scope === tier && (
                        <span className="text-arena-body font-bold text-arena-danger">
                          {error.message}
                        </span>
                      )}
                    </p>
                  </article>
                );
              })}
            </div>
            <p className="text-arena-meta text-arena-text-muted">
              {t("cardNote")}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
