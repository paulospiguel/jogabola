import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { isAppLaunched } from "@/lib/launch-gate";
import { RoadmapBoard } from "../_components/roadmap-board";
import { LIVE_FEATURES } from "../_components/roadmap-features";
import { pageMetadata } from "../_components/site-metadata";

export default async function RoadmapPage() {
  const t = await getTranslations("touchline");
  const board = await getTranslations("home.roadmap");
  return (
    <main className="ui road-page">
      <section className="road">
        <div className="wrap">
          <div className="hd">
            <h1>
              {t("passLead")} <em>{t("passEnd")}</em>
            </h1>
            <p>
              {!isAppLaunched() && `${t("limited")} `}
              {board("body")}
            </p>
          </div>
          <RoadmapBoard detailed />
        </div>
      </section>
      <section className="today" aria-labelledby="today-title">
        <div className="wrap">
          <h2 id="today-title">{board("today")}</h2>
          <dl>
            {LIVE_FEATURES.map(({ key, icon: Icon }) => (
              <div key={key}>
                <dt>
                  <Icon className="i" aria-hidden />
                  {board(`live.${key}.name`)}
                </dt>
                <dd>{board(`live.${key}.body`)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section className="stay">
        <div className="wrap">
          <h2>{t("stay")}</h2>
          <p>{t("updates")}</p>
          <Link className="btn press" href="/waitlist">
            {t("list")}
          </Link>
        </div>
      </section>
    </main>
  );
}

export const generateMetadata = pageMetadata("roadmap");
