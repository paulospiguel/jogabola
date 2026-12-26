import { useTranslations } from "next-intl";
import { PlansSection } from "../_components/plans-section";
import { pageMetadata } from "../_components/site-metadata";

import { SiteShot } from "../_components/site-shot";

function PlansHero() {
  const t = useTranslations();
  return (
    <SiteShot kind="plans">
      <p className="site-label">{t("footer.links.plans")}</p>
      <h1>
        {t("touchline.planLead")} <em>{t("touchline.planEnd")}</em>
      </h1>
    </SiteShot>
  );
}
export default function PricingPage() {
  return (
    <main className="site-pages site-prices">
      <PlansHero />
      <PlansSection />
    </main>
  );
}

export const generateMetadata = pageMetadata("pricing");
