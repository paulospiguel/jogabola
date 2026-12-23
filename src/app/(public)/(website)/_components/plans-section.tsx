"use client";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { PLAN_LIMITS, PLAN_ORDER, PLAN_PRICING } from "@/constants/plans";
import { FEATURES } from "@/lib/features";
import { SiteLink } from "./site-links";
import { useSiteEntry } from "./site-navigation";

export function PlansSection() {
  const t = useTranslations();
  const locale = useLocale();
  const { session, href, limited } = useSiteEntry();
  const money = useMemo(
    () =>
      new Intl.NumberFormat(locale === "pt" ? "pt-PT" : locale, {
        style: "currency",
        currency: "EUR",
        minimumFractionDigits: 0,
      }),
    [locale],
  );
  const [cycle, setCycle] = useState<"monthly" | "annual">("monthly");
  const annual = cycle === "annual";

  const free = PLAN_LIMITS.free;

  return (
    <>
      <section className="site-free">
        <header>
          <h2>{t("insideGame.free")}</h2>
          <strong>{money.format(PLAN_PRICING.free.monthlyEur)}</strong>
        </header>
        <p>
          {t("insideGame.limits", {
            teams: free.maxTeams,
            players: free.maxPlayersPerTeam,
            events: free.maxEventsPerMonth,
          })}
          {FEATURES.clubCalendar && <> {t("touchline.free")}</>}
        </p>
        {limited && <b>{t("touchline.limited")}</b>}
        <SiteLink href={href} primary>
          {limited
            ? t("touchline.list")
            : session
              ? t("header.arena")
              : t("header.launchJourney")}
        </SiteLink>
      </section>
      <section className="site-upgrades">
        <div className="site-capacity">
          <h2>{t("touchline.capacity")}</h2>
          <p>
            {t(
              FEATURES.clubCalendar
                ? "insideGame.quota"
                : "insideGame.teamQuota",
            )}{" "}
            {t("touchline.shared")}
          </p>
        </div>
        <div className="site-compare">
          <h2>{t("insideGame.grow")}</h2>
          <p>{t("touchline.paid")}</p>
          <fieldset aria-label={t("homePlans.grow.cta")}>
            {(["monthly", "annual"] as const).map(value => (
              <button
                type="button"
                className="press"
                key={value}
                aria-pressed={cycle === value}
                onClick={() => setCycle(value)}
              >
                {t(`pricingPage.billing.${value}`)}
              </button>
            ))}
          </fieldset>
        </div>
        <div className="site-tiers">
          {PLAN_ORDER.filter(
            plan => plan !== "free" && plan !== "champion",
          ).map(plan => {
            const pricing = PLAN_PRICING[plan];
            const limits = PLAN_LIMITS[plan];
            return (
              <article
                className={pricing.isFeatured ? "featured" : undefined}
                key={plan}
              >
                {pricing.isFeatured && (
                  <p className="site-label">{t("pricingPage.recommended")}</p>
                )}
                <header>
                  <h3>{t(`pricingPage.plans.${plan}.name`)}</h3>
                  <strong key={cycle} aria-live="polite">
                    {money.format(
                      annual ? pricing.annualMonthlyEur : pricing.monthlyEur,
                    )}
                  </strong>
                  {annual && (
                    <small>
                      {t("touchline.perYear", {
                        price: money.format(pricing.annualMonthlyEur * 12),
                      })}
                    </small>
                  )}
                  <small>
                    {t(annual ? "touchline.annual" : "touchline.perMonth")}
                  </small>
                </header>
                <p>{t(`touchline.${plan}`)}</p>
                <dl>
                  {(
                    [
                      ["teams", limits.maxTeams],
                      ["players", limits.maxPlayersPerTeam],
                      ["events", limits.maxEventsPerMonth],
                    ] as const
                  ).map(([label, count]) => (
                    <div key={label}>
                      <dt>{t(`touchline.${label}`)}</dt>
                      <dd>{count}</dd>
                    </div>
                  ))}
                </dl>
                <SiteLink href={`/waitlist?plan=${plan}`}>
                  {t("touchline.list")}
                </SiteLink>
              </article>
            );
          })}
        </div>
        <article className="site-champion">
          <header>
            <h3>{t("pricingPage.plans.champion.name")}</h3>
            <b>{t("touchline.quote")}</b>
          </header>
          <p>{t("touchline.tailored")}</p>
          <SiteLink href="/contact?plan=champion#champion">
            {t("insideGame.contact")}
          </SiteLink>
        </article>
      </section>
    </>
  );
}
