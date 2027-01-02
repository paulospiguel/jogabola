import "./home.css";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { FEATURES } from "@/lib/features";
import { ClubSection } from "./_components/club-section";
import { FaqSection } from "./_components/faq-section";
import { GameClosing } from "./_components/game-closing";
import { HeroSection } from "./_components/hero-section";
import { ImpactSection } from "./_components/impact-section";
import { PlansTeaserSection } from "./_components/plans-teaser-section";
import { ProductShowcaseSection } from "./_components/product-showcase-section";
import { RoadmapSection } from "./_components/roadmap-section";
import { SecretarySection } from "./_components/secretary-section";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  const locale = await getLocale();
  const title = FEATURES.clubCalendar
    ? t("homeSecretary.pageTitle")
    : `${t("company.name")} | ${t("entry.team")}`;
  const description = t(
    FEATURES.clubCalendar
      ? "homeSecretary.description"
      : "homeHero.description",
  );
  const images = [
    {
      url: "/images/website/jb-chegada.webp",
      alt: t("home.hero.photo"),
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
    <main className="ui">
      <HeroSection />
      <ProductShowcaseSection />
      <ImpactSection />
      {FEATURES.clubCalendar && <ClubSection />}
      <SecretarySection />
      <RoadmapSection />
      <PlansTeaserSection />
      <FaqSection />
      <GameClosing />
    </main>
  );
}
