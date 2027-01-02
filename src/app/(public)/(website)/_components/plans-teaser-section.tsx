"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type CSSProperties, useState } from "react";
import {
  PLAN_LIMITS,
  PLAN_PRICING,
  SELLABLE_PLAN_TIERS,
} from "@/constants/plans";
import { useAnalytics } from "@/providers/analytics";
import { useEntryLabel } from "./home-action";
import { useSiteEntry } from "./site-navigation";
import { useEuros } from "./use-euros";

const PERIODS = ["monthly", "annual"] as const;
/** One step past the largest self-service plan stands for "more than that". */
const MAX = PLAN_LIMITS.pro.maxTeams + 1;

function smallestPlan(teams: number) {
  return (
    SELLABLE_PLAN_TIERS.find(plan => teams <= PLAN_LIMITS[plan].maxTeams) ??
    "champion"
  );
}

export function PlansTeaserSection() {
  const t = useTranslations("home.plans");
  const site = useTranslations();
  const euros = useEuros();
  const entryLabel = useEntryLabel();
  const { href, limited } = useSiteEntry();
  const { logEvent } = useAnalytics();
  const [teams, setTeams] = useState(1);
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("monthly");

  const plan = smallestPlan(teams);
  const limits = PLAN_LIMITS[plan];
  const pricing = PLAN_PRICING[plan];
  const free = plan === "free";
  const price =
    period === "annual" ? pricing.annualMonthlyEur : pricing.monthlyEur;
  const over = teams === MAX;
  const unit = t(teams === 1 ? "one" : "many");

  function action() {
    if (free) return { href, label: entryLabel };
    if (pricing.isContactOnly)
      return {
        href: "/contact?plan=champion#champion",
        label: site("insideGame.contact"),
      };
    return { href: `/waitlist?plan=${plan}`, label: site("touchline.list") };
  }
  function state() {
    if (pricing.isContactOnly) return t("customState");
    if (!free) return t("earlyState");
    return limited ? site("touchline.limited") : t("freeState");
  }
  const next = action();

  return (
    <section id="plans" className="plans" aria-labelledby="plans-title">
      <div className="wrap g">
        <div>
          <h2 id="plans-title">{t("title")}</h2>
          <p className="lead">{t("body")}</p>
          <div className="big" aria-hidden="true">
            <span>{over ? `${MAX - 1}+` : teams}</span>
            <small>{unit}</small>
          </div>
          <input
            type="range"
            min={1}
            max={MAX}
            value={teams}
            aria-label={t("slider")}
            aria-valuetext={
              over ? t("over", { count: MAX - 1 }) : `${teams} ${unit}`
            }
            style={
              { "--v": `${((teams - 1) / (MAX - 1)) * 100}%` } as CSSProperties
            }
            onChange={event => setTeams(Number(event.target.value))}
          />
        </div>
        <div className="offer">
          <div className="t">
            <h3>{site(`pricingPage.plans.${plan}.name`)}</h3>
            {/* biome-ignore lint/a11y/useSemanticElements: toggle buttons, not form fields. */}
            <div
              className="per"
              role="group"
              aria-label={t("period")}
              hidden={free || pricing.isContactOnly}
            >
              {PERIODS.map(option => (
                <button
                  key={option}
                  type="button"
                  className="press"
                  aria-pressed={period === option}
                  onClick={() => setPeriod(option)}
                >
                  {t(option)}
                </button>
              ))}
            </div>
          </div>
          <p className="price">
            {price == null ? site("touchline.quote") : euros(price)}
            {!free && price != null && (
              <small>
                {" "}
                {t(period === "annual" ? "perMonthAnnual" : "perMonth")}
              </small>
            )}
          </p>
          <p className="state">{state()}</p>
          <ul>
            {pricing.isContactOnly ? (
              <li>
                {t("capacity")}
                <b>{site("homePlans.custom")}</b>
              </li>
            ) : (
              <>
                <li>
                  {t("teams")}
                  <b>{limits.maxTeams}</b>
                </li>
                <li>
                  {t("players")}
                  <b>{limits.maxPlayersPerTeam}</b>
                </li>
                <li>
                  {t("events")}
                  <b>{limits.maxEventsPerMonth}</b>
                </li>
              </>
            )}
          </ul>
          <Link
            className="btn press"
            href={next.href}
            onClick={() =>
              logEvent("landing_cta_clicked", undefined, {
                location: "plans",
                destination: plan,
              })
            }
          >
            {next.label}
          </Link>
          <Link className="lnk press" href="/pricing">
            {t("compare")}
            <ArrowRight className="i" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
