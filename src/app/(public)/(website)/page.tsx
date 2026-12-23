import "./home.css";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { FaqSection } from "./_components/faq-section";
import { GameClosing } from "./_components/game-closing";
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
    {
      url: "/images/website/field.webp",
      alt: (await getTranslations("insideGame"))("photo"),
    },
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
    <main className="game-home">
      <HeroSection />
      <ProductShowcaseSection />

      <ImpactSection />
      <SecretarySection />
      <div className="game-commercial">
        <PlansTeaserSection />
        <FaqSection />
      </div>
      <GameClosing />
    </main>
  );
}
