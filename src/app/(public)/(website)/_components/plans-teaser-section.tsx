"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { PLAN_LIMITS, PLAN_PRICING, type PlanTier } from "@/constants/plans";
import { cn } from "@/lib/utils";
import { formatPriceEur } from "./plans-section";
import { SectionHeading, SectionShell } from "./section-shell";

const TEASER_PLANS: readonly PlanTier[] = ["free", "basic", "amateur", "pro"];

export function PlansTeaserSection() {
  const t = useTranslations("homePage.plansTeaser");
  const planT = useTranslations("pricingPage.plans");

  return (
    <SectionShell id="planos" label={t("title")}>
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
        <SectionHeading>{t("title")}</SectionHeading>
        <p className="max-w-xl text-base leading-7 text-arena-text-sec">
          {t("subtitle")}
        </p>
      </div>

      <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TEASER_PLANS.map(plan => {
          const price = PLAN_PRICING[plan].monthlyEur ?? 0;
          const limits = PLAN_LIMITS[plan];
          return (
            <li
              key={plan}
              className={cn(
                "flex flex-col gap-3 rounded-2xl border bg-arena-surface/70 p-5",
                PLAN_PRICING[plan].isFeatured
                  ? "border-arena-primary/45"
                  : "border-arena-border",
              )}
            >
              <span className="font-sora text-lg font-extrabold text-arena-text">
                {planT(`${plan}.name`)}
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
            </li>
          );
        })}
      </ul>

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
