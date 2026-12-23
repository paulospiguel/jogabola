import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FEATURES } from "@/lib/features";

const titles = {
  pricing: "footer.links.plans",
  "ai-secretary": "homePage.nav.evolution",
  roadmap: "footer.links.roadmap",
  contact: "contactPage.title",
  waitlist: "waitlist.title",
  privacy: "legal.privacy.title",
  terms: "legal.terms.title",
  disclaimer: "disclaimerPage.title",
} as const;

export function pageMetadata(page: keyof typeof titles) {
  return async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations();
    const title = `${t(titles[page])} | ${t("company.name")}`;
    const url = `/${page}`;
    function describe() {
      if (page === "privacy" || page === "terms" || page === "disclaimer")
        return t("company.slogan");
      if (!FEATURES.clubCalendar && page === "waitlist")
        return t("touchline.teamWaitIntro");
      if (!FEATURES.clubCalendar && page === "contact")
        return t("touchline.teamContact");
      return t(`touchline.meta.${page}`);
    }
    const description = describe();
    const images =
      page === "ai-secretary" ? ["/images/website/capitao.webp"] : undefined;
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { title, description, url, type: "website", images },
      twitter: {
        title,
        description,
        card: images ? "summary_large_image" : "summary",
        images,
      },
    };
  };
}
