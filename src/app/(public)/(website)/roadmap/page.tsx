import { Check, X } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { FEATURES } from "@/lib/features";
import { isAppLaunched } from "@/lib/launch-gate";
import { SiteLink } from "../_components/site-links";
import { pageMetadata } from "../_components/site-metadata";
import { SiteShot } from "../_components/site-shot";

export default async function RoadmapPage() {
  const site = await getTranslations();
  const t = await getTranslations("touchline");
  const steps = [
    {
      key: "game",
      state: "live",
      action: <SiteLink href="/pricing">{t("view")}</SiteLink>,
    },
    ...(FEATURES.clubCalendar
      ? ([{ key: "club", state: "live" }] as const)
      : []),
    {
      key: "assistant",
      state: "development",
      action: (
        <SiteLink href="/ai-secretary">{site("homeSecretary.learn")}</SiteLink>
      ),
    },
    {
      key: "tiers",
      state: "early",
      action: <SiteLink href="/pricing">{site("homePlans.grow.cta")}</SiteLink>,
    },
    { key: "reports", state: "planned" },
    { key: "leagues", state: "study" },
  ] as const;
  return (
    <main className="site-pages site-road">
      <SiteShot kind="road">
        <p className="site-label">{site("footer.links.roadmap")}</p>
        <h1>
          {t("passLead")} <em>{t("passEnd")}</em>
        </h1>
      </SiteShot>
      <div className="site-road-body">
        <p>
          {!isAppLaunched() && t("limited")} {t("dates")}
        </p>
        <ol>
          {steps.map(step => (
            <li data-state={step.state} key={step.key}>
              <span aria-hidden>
                {step.state === "live" ? (
                  <Check size={16} strokeWidth={3} />
                ) : step.state === "study" ? (
                  <X size={21} />
                ) : null}
              </span>
              <p className="site-label">{t(step.state)}</p>
              <h2>
                {step.key === "assistant"
                  ? site("homePage.nav.evolution")
                  : t(`${step.key}Title`)}
              </h2>
              <p>{t(step.key)}</p>
              {"action" in step && step.action}
            </li>
          ))}
        </ol>
      </div>
      <section className="site-end">
        <h2>{t("stay")}</h2>
        <p>{t("updates")}</p>
        <SiteLink href="/waitlist" primary>
          {t("list")}
        </SiteLink>
      </section>
    </main>
  );
}

export const generateMetadata = pageMetadata("roadmap");
