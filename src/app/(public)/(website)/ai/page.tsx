import { ArrowDown, Check } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { SiteLink } from "../_components/site-links";
import { pageMetadata } from "../_components/site-metadata";
import { SiteShot } from "../_components/site-shot";

export default function AiClubPage() {
  const t = useTranslations("touchline");
  const g = useTranslations("insideGame");
  const site = useTranslations();
  return (
    <main className="site-pages site-ai">
      <div className="site-opening">
        <SiteShot kind="ai">
          <p className="site-label">{site("homePage.nav.evolution")}</p>
          <p>{t("pilot")}</p>
          <h1>
            {t("question")}
            <br />
            {t("play")} <em>{t("day")}</em>
          </h1>
          <SiteLink primary href="/waitlist">
            {t("list")}
          </SiteLink>
        </SiteShot>
        <div className="site-intro">
          <p>{g("secretary")}</p>
          <a className="site-link press" href="#evolution">
            {t("example")}
            <ArrowDown aria-hidden size={18} />
          </a>
        </div>
      </div>
      <section className="site-demo" id="evolution">
        <div>
          <p className="site-label">{t("sample")}</p>
          <h2>{t("answered")}</h2>
          <p>{t("status")}</p>
        </div>
        <figure>
          <div className="site-board">
            <Image
              alt=""
              src="/images/website/board.webp"
              fill
              sizes="(max-width:500px) 115vw,520px"
            />
            <div className="site-draft">
              <header>
                <Image
                  src="/images/tiago-avatar.webp"
                  alt=""
                  width={34}
                  height={34}
                />
                <div>
                  <strong>{g("player")}</strong>
                  <small>{g("pending")}</small>
                </div>
              </header>
              <p>{g("reply")}</p>
              <p className="site-label">{t("draft")}</p>
              <blockquote>
                {g("ask")} {t("arrival")}
              </blockquote>
              <b>{t("review")}</b>
            </div>
          </div>
          <figcaption>{t("demo")}</figcaption>
        </figure>
      </section>
      <section className="site-control" id="control">
        <h2>{t("control")}</h2>
        {(["doubt", "access", "budget"] as const).map(key => (
          <article key={key}>
            <Check aria-hidden size={18} />
            <h3>{t(`${key}Title`)}</h3>
            <p>{t(key)}</p>
          </article>
        ))}
      </section>
      <section className="site-end">
        <h2>{t("try")}</h2>
        <p>{t("general")}</p>
        <SiteLink primary href="/waitlist">
          {t("list")}
        </SiteLink>
        <SiteLink href="/pricing">{site("homePlans.grow.cta")}</SiteLink>
      </section>
    </main>
  );
}

export const generateMetadata = pageMetadata("ai");
