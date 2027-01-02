import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { RoadmapBoard } from "./roadmap-board";

export function RoadmapSection() {
  const t = useTranslations("home.roadmap");
  return (
    <section className="road" id="roadmap" aria-labelledby="roadmap-title">
      <div className="wrap">
        <div className="hd">
          <h2 id="roadmap-title">
            {t("lead")} <em>{t("accent")}</em>
          </h2>
          <p>{t("body")}</p>
        </div>
        <RoadmapBoard />
        <Link className="lnk press" href="/roadmap">
          {t("all")}
          <ArrowRight className="i" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
