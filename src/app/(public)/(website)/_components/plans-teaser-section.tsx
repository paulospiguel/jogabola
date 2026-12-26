"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { PLAN_PRICING } from "@/constants/plans";
import { FEATURES } from "@/lib/features";
import { useAnalytics } from "@/providers/analytics";
import { Limits } from "./home-action";
import { useSiteEntry } from "./site-navigation";
import { MatchBall } from "./three/match-ball";
export function PlansTeaserSection() {
  const t = useTranslations();
  const locale = useLocale();
  const { session, href, limited } = useSiteEntry();
  const { logEvent } = useAnalytics();
  const euros = new Intl.NumberFormat(locale === "pt" ? "pt-PT" : locale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
  });
  const pricing = PLAN_PRICING.basic;
  function action(destination: string, href: string, label: string) {
    return (
      <Link
        className="press"
        href={href}
        onClick={() =>
          logEvent("landing_cta_clicked", undefined, {
            location: "plans",
            destination,
          })
        }
      >
        {label} <ArrowRight size={16} aria-hidden />
      </Link>
    );
  }
  return (
    <section id="plans" className="game-plans">
      <header>
        <h2>{t(limited ? "homePage.nav.plans" : "insideGame.freeTitle")}</h2>
        <MatchBall />
      </header>
      <p className="game-quota">
        {limited && <strong>{t("touchline.limited")} </strong>}
        {t(FEATURES.clubCalendar ? "insideGame.quota" : "insideGame.teamQuota")}
      </p>
      <article>
        <h3>{t("insideGame.free")}</h3>
        <b>{euros.format(PLAN_PRICING.free.monthlyEur)}</b>
        <div>
          <p>
            <Limits />
          </p>
          {action(
            "free",
            href,
            limited
              ? t("touchline.list")
              : session?.user
                ? t("homePlans.arena")
                : t("header.launchJourney"),
          )}
        </div>
      </article>
      <article>
        <h3>{t("insideGame.grow")}</h3>
        <p>
          {t("insideGame.monthly", { price: euros.format(pricing.monthlyEur) })}
        </p>
        {pricing.annualMonthlyEur != null && (
          <p>
            {t("insideGame.annual", {
              price: euros.format(pricing.annualMonthlyEur),
            })}
          </p>
        )}
        <div>
          <p>{t("insideGame.early")}</p>
          {action("grow", "/pricing", t("homePlans.grow.cta"))}
        </div>
      </article>
      <article>
        <div>
          <h3>{t("homePlans.custom")}</h3>
          {action(
            "club",
            "/contact?plan=champion#champion",
            t("insideGame.contact"),
          )}
        </div>
      </article>
    </section>
  );
}
