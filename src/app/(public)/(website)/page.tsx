import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { FaqSection } from "./_components/faq-section";
import { FinalCtaSection } from "./_components/final-cta-section";
import { HeroSection } from "./_components/hero-section";
import { ImpactSection } from "./_components/impact-section";
import { PlansTeaserSection } from "./_components/plans-teaser-section";
import { ProductShowcaseSection } from "./_components/product-showcase-section";
import { SecretarySection } from "./_components/secretary-section";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("homeSecretary");
  const locale = await getLocale();
  const title = t("pageTitle");
  const description = t("description");
  const images = [
    { url: "/images/website/jb-chegada.webp", alt: t("photoAlt") },
  ];
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images,
      type: "website",
      url: "/",
      siteName: "JogaBola",
      locale: locale === "pt" ? "pt_PT" : locale,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default function Home() {
  return (
    <main className="relative overflow-x-clip bg-arena-bg font-[family-name:var(--font-inter)] text-arena-text [&_section[id]]:scroll-mt-24 [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4">
      <HeroSection />
      <ProductShowcaseSection />
      <SecretarySection />
      <ImpactSection />
      <PlansTeaserSection />
      <FaqSection />
      <FinalCtaSection />
    </main>
  );
}
