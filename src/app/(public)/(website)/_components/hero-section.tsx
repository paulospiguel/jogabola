import { getImageProps } from "next/image";
import { useTranslations } from "next-intl";
import { DemoModal } from "@/components/demo/demo-modal";
import { FEATURES } from "@/lib/features";
import { HomeAction, Limits } from "./home-action";
import { TacticalPitchCanvas } from "./three/tactical-pitch-canvas";
export function HeroSection() {
  const t = useTranslations("insideGame");
  const photo = {
    alt: t("photo"),
    fill: true,
    loading: "eager" as const,
    fetchPriority: "high" as const,
  };
  const wide = getImageProps({
    ...photo,
    src: "/images/website/field.webp",
    sizes: "100vw",
  });
  const mobile = getImageProps({
    ...photo,
    src: "/images/website/field-mobile.webp",
    sizes: "(max-width:440px) 460px,100vw",
  });
  return (
    <section className="game-hero">
      <div className="game-field">
        <div className="game-camera">
          <picture>
            <source
              media="(min-width:760px)"
              srcSet={wide.props.srcSet}
              sizes={wide.props.sizes}
            />
            <img {...mobile.props} alt={t("photo")} />
          </picture>
          <TacticalPitchCanvas />
        </div>
        <div className="game-heading">
          <h1>
            <span>{t("start")}</span>{" "}
            <em>{t(FEATURES.clubCalendar ? "end" : "teamEnd")}</em>
          </h1>
          <p>{t(FEATURES.clubCalendar ? "line" : "teamLine")}</p>
        </div>
      </div>
      <div className="game-intro">
        <DemoModal />
        <div className="game-first">
          <h2>{t("first")}</h2>
          <HomeAction location="hero" />
          <p>
            <Limits />
          </p>
        </div>
      </div>
    </section>
  );
}
