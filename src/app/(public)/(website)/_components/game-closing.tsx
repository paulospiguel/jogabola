import Image from "next/image";
import { useTranslations } from "next-intl";
import { FEATURES } from "@/lib/features";
import { HomeAction } from "./home-action";
export function GameClosing() {
  const t = useTranslations("insideGame");
  return (
    <section className="game-closing">
      <div className="game-photo">
        <Image
          src="/images/website/kick.webp"
          fill
          alt=""
          sizes="(min-width: 760px) 52vw, 100vw"
        />
        <svg aria-hidden="true" viewBox="0 0 390 390">
          <path d="M68 409L274 320M144 356l52 16" />
        </svg>
      </div>
      <div>
        <h2>
          {t("closing")} <em>{t("closingEnd")}</em>
        </h2>
        <p>{t(FEATURES.clubCalendar ? "closingBody" : "teamClosing")}</p>
        <HomeAction location="final_primary" />
      </div>
    </section>
  );
}
