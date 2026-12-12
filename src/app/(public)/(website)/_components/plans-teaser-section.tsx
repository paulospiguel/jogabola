"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Check,
  Crown,
  Flame,
  Shield,
  Sparkles,
  Star,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { PLAN_LIMITS, PLAN_PRICING, type PlanTier } from "@/constants/plans";
import { cn } from "@/lib/utils";
import { formatPriceEur } from "./plans-section";
import { SectionHeading, SectionShell } from "./section-shell";

const TEASER_PLANS: readonly PlanTier[] = ["free", "basic", "amateur", "pro"];

const PLAN_ICONS: Record<PlanTier, typeof Zap> = {
  free: Zap,
  basic: Shield,
  amateur: Flame,
  pro: Sparkles,
  champion: Crown,
};

const DEFAULT_PLAN: PlanTier =
  TEASER_PLANS.find(plan => PLAN_PRICING[plan].isFeatured) ?? "free";

export function PlansTeaserSection() {
  const t = useTranslations("homePage.plansTeaser");
  const planT = useTranslations("pricingPage.plans");
  const pricingT = useTranslations("pricingPage");
  const [selected, setSelected] = useState<PlanTier>(DEFAULT_PLAN);
  const panelId = useId();

  const selectedLimits = PLAN_LIMITS[selected];
  const selectedPrice = PLAN_PRICING[selected].monthlyEur ?? 0;
  const selectedFeatured = PLAN_PRICING[selected].isFeatured;
  const selectedFeatures = planT.raw(`${selected}.features`) as string[];
  const SelectedIcon = PLAN_ICONS[selected];
  const ctaHref = selected === "free" ? "/auth" : `/waitlist?plan=${selected}`;

  return (
    <SectionShell id="planos" label={t("title")}>
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
        <SectionHeading>{t("title")}</SectionHeading>
        <p className="max-w-xl text-base leading-7 text-arena-text-sec">
          {t("subtitle")}
        </p>
      </div>

      <div
        role="tablist"
        aria-label={t("selectorAriaLabel")}
        className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {TEASER_PLANS.map(plan => {
          const price = PLAN_PRICING[plan].monthlyEur ?? 0;
          const limits = PLAN_LIMITS[plan];
          const featured = PLAN_PRICING[plan].isFeatured;
          const isActive = plan === selected;
          const Icon = PLAN_ICONS[plan];

          return (
            <button
              key={plan}
              type="button"
              role="tab"
              id={`${panelId}-tab-${plan}`}
              aria-selected={isActive}
              aria-controls={`${panelId}-panel`}
              onClick={() => setSelected(plan)}
              className={cn(
                "press relative flex flex-col gap-3 rounded-2xl border p-5 text-left transition-all duration-200",
                featured
                  ? "bg-linear-to-b from-arena-primary/12 via-arena-surface to-arena-surface"
                  : "bg-arena-surface/70",
                isActive
                  ? "border-arena-primary shadow-[0_0_32px_rgba(124,255,79,0.16)] ring-1 ring-arena-primary/60"
                  : featured
                    ? "border-arena-primary/45 hover:border-arena-primary/70"
                    : "border-arena-border hover:border-arena-primary/35",
              )}
            >
              {featured && (
                <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-full bg-arena-primary px-3 py-1 text-[10px] font-extrabold tracking-widest text-[#0B0F14] uppercase">
                  <Star className="size-3 fill-current" />
                  {pricingT("recommended")}
                </span>
              )}

              <span className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-lg border transition-colors",
                    isActive
                      ? "border-arena-primary/50 bg-arena-primary/15 text-arena-primary"
                      : "border-arena-border bg-arena-bg text-arena-text-sec",
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <span className="font-sora text-lg font-extrabold text-arena-text">
                  {planT(`${plan}.name`)}
                </span>
              </span>

              <span className="font-sora text-3xl font-extrabold text-arena-text tabular-nums">
                {formatPriceEur(price)}
                <span className="ml-1 text-xs font-semibold text-arena-text-muted">
                  {t("perMonth")}
                </span>
              </span>

              <span className="text-sm text-arena-text-sec">
                {t("limits", {
                  teams: limits.maxTeams,
                  players: limits.maxPlayersPerTeam,
                })}
              </span>

              <span
                className={cn(
                  "mt-1 text-xs font-bold transition-colors",
                  isActive ? "text-arena-primary" : "text-arena-text-muted",
                )}
              >
                {isActive ? t("selected") : t("seeDetails")}
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`${panelId}-panel`}
        aria-labelledby={`${panelId}-tab-${selected}`}
        className="mt-4"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={selected}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className={cn(
              "grid gap-8 rounded-[22px] border bg-arena-surface/85 p-6 sm:p-8 lg:grid-cols-[0.9fr_1.1fr]",
              selectedFeatured
                ? "border-arena-primary/45"
                : "border-arena-border",
            )}
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex size-11 items-center justify-center rounded-xl border border-arena-primary/40 bg-arena-primary/15 text-arena-primary">
                  <SelectedIcon className="size-5" />
                </span>
                <span className="rounded-full border border-arena-border bg-arena-bg/80 px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-arena-text-sec uppercase">
                  {planT(`${selected}.badge`)}
                </span>
                {selectedFeatured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-arena-primary px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-[#0B0F14] uppercase">
                    <Star className="size-3 fill-current" />
                    {t("mostChosen")}
                  </span>
                )}
              </div>

              <h3 className="font-sora text-2xl font-extrabold text-arena-text">
                {planT(`${selected}.name`)}
                <span className="ml-3 text-arena-primary tabular-nums">
                  {formatPriceEur(selectedPrice)}
                  <span className="ml-1 text-xs font-semibold text-arena-text-muted">
                    {t("perMonth")}
                  </span>
                </span>
              </h3>

              <p className="text-sm leading-6 text-arena-text-sec">
                {planT(`${selected}.description`)}
              </p>

              <dl className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["teams", selectedLimits.maxTeams],
                    ["players", selectedLimits.maxPlayersPerTeam],
                    ["events", selectedLimits.maxEventsPerMonth],
                  ] as const
                ).map(([key, value]) => (
                  <div
                    key={key}
                    className="rounded-xl border border-arena-border bg-arena-bg/70 px-3 py-2.5"
                  >
                    <dd className="font-sora text-xl font-extrabold text-arena-text tabular-nums">
                      {value}
                    </dd>
                    <dt className="text-[11px] font-semibold text-arena-text-muted">
                      {pricingT(`limits.${key}`)}
                    </dt>
                  </div>
                ))}
              </dl>

              <p className="flex items-center gap-2 text-sm font-semibold text-arena-text">
                <Bot
                  className={cn(
                    "size-4",
                    selectedLimits.includesVirtualStaff
                      ? "text-arena-primary"
                      : "text-arena-text-muted",
                  )}
                />
                {planT(`${selected}.aiSummary`)}
              </p>
            </div>

            <div className="flex flex-col justify-between gap-6">
              <ul className="grid gap-3">
                {selectedFeatures.map(feature => (
                  <li
                    key={feature}
                    className="flex items-start gap-2.5 text-sm leading-6 text-arena-text-sec"
                  >
                    <Check className="mt-1 size-4 shrink-0 text-arena-primary" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Link
                href={ctaHref}
                className="press inline-flex w-full items-center justify-center gap-2 rounded-full bg-arena-primary px-5 py-3 text-sm font-extrabold text-[#0B0F14] no-underline transition-opacity hover:opacity-90 sm:w-auto sm:self-start"
              >
                {planT(`${selected}.cta`)}
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <Link
        href="/pricing"
        className="press mt-8 inline-flex items-center gap-2 rounded-full border border-arena-border bg-arena-surface px-5 py-3 text-sm font-bold text-arena-text no-underline transition-colors hover:border-arena-primary/45"
      >
        {t("cta")}
        <ArrowRight className="size-4" />
      </Link>
    </SectionShell>
  );
}
