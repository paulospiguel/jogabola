import { Shield, Shirt } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { HomeAction } from "./home-action";
export function ImpactSection() {
  const t = useTranslations("insideGame");
  return (
    <section id="impact" className="game-impact">
      <div className="game-photo">
        <Image
          src="/images/website/huddle.webp"
          fill
          sizes="(min-width: 760px) 50vw, 100vw"
          alt={useTranslations("homeAudience")("photoAlt")}
        />
        <svg aria-hidden="true" viewBox="0 0 390 390">
          <path d="M75 310Q240 428 336 265" strokeDasharray="9 10" />
          <path d="M328 255l17 16m-1-17-16 18" />
        </svg>
      </div>
      <div className="game-roles">
        <h2>
          {t("group")} <em>{t("club")}</em>
        </h2>
        {(
          [
            ["independent", "teamBody", Shirt],
            ["clubName", "clubBody", Shield],
          ] as const
        ).map(([title, body, Icon]) => (
          <article key={title}>
            <Icon aria-hidden size={30} strokeWidth={1.5} />
            <div>
              <h3>{t(title)}</h3>
              <p>{t(body)}</p>
            </div>
          </article>
        ))}
        <p>{t("history")}</p>
        <HomeAction location="impact" />
      </div>
    </section>
  );
}
