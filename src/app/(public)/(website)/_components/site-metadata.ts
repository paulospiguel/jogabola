import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

const titles = {
  pricing: "footer.links.plans",
  ai: "homePage.nav.evolution",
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
    return {
      title,
      openGraph: { title, url: `/${page}`, type: "website" },
      twitter: { title, card: "summary" },
    };
  };
}
