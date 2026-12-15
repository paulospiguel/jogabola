"use client";

import { ArrowRight, Building2, Shield, Users } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { PLAN_LIMITS, PLAN_PRICING } from "@/constants/plans";
import { useSession } from "@/lib/auth-client";
import { useAnalytics } from "@/providers/analytics";

export function PlansTeaserSection() {
  const t = useTranslations("homePlans");
  const locale = useLocale();
  const { data: session } = useSession();
  const { logEvent } = useAnalytics();
  const euros = new Intl.NumberFormat(locale === "pt" ? "pt-PT" : locale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
  });
  const paths = [
    {
      key: "free",
      icon: Users,
      price: euros.format(PLAN_PRICING.free.monthlyEur),
      href: session?.user ? "/arena" : "/auth",
    },
    {
      key: "grow",
      icon: Shield,
      price: t("from", { price: euros.format(PLAN_PRICING.basic.monthlyEur) }),
      href: "/pricing",
    },
    {
      key: "club",
      icon: Building2,
      price: t("custom"),
      href: "/contact?plan=champion",
    },
  ] as const;
  return (
    <section
      id="planos"
      aria-labelledby="home-plans-title"
      className="bg-white px-5 scroll-mt-24 py-10 text-[#102e22] md:px-10 lg:px-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1200px]">
        <h2
          id="home-plans-title"
          className="font-sora text-3xl leading-tight font-bold tracking-tight sm:text-5xl"
        >
          {t("title")}
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {paths.map(({ key, price, href, icon: Icon }) => (
            <article
              key={key}
              className="flex min-w-0 flex-col items-start rounded-2xl border border-[#dce7df] bg-[#f7faf7] p-4 lg:p-7"
            >
              <h3 className="flex items-center gap-2 font-semibold">
                <Icon
                  aria-hidden
                  size={20}
                  className="shrink-0 text-[#087a48]"
                />
                {t(`${key}.title`)}
              </h3>
              <p className="mt-2 font-sora text-2xl font-bold tracking-tight">
                {price}
              </p>
              <p className="mt-2 mb-2 lg:mb-6 leading-6 text-[#496456]">
                {t(`${key}.body`, {
                  teams: PLAN_LIMITS.free.maxTeams,
                  players: PLAN_LIMITS.free.maxPlayersPerTeam,
                })}
              </p>
              <Link
                href={href}
                onClick={() =>
                  logEvent("landing_cta_clicked", undefined, {
                    location: "plans",
                    destination: key,
                  })
                }
                className="press mt-auto inline-flex min-h-11 items-center gap-2 font-bold text-[#09663e] underline-offset-4 hover:underline"
              >
                {key === "free" && session?.user ? t("arena") : t(`${key}.cta`)}
                <ArrowRight size={17} aria-hidden className="shrink-0" />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
