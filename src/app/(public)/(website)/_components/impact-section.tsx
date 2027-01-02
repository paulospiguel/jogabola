"use client";

import { ArrowUpRight, Shirt } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ClubCrestIcon } from "@/components/arena/club-crest-icon";
import { FEATURES } from "@/lib/features";
import { useAnalytics } from "@/providers/analytics";
import { managementHref } from "./entry-destination";
import { HomeAction } from "./home-action";
import { useSiteEntry } from "./site-navigation";

const paths = [
  { intent: "team", title: "independent", Icon: Shirt },
  { intent: "club", title: "clubName", Icon: ClubCrestIcon },
] as const;

export function ImpactSection() {
  const t = useTranslations("insideGame");
  const { limited, destination } = useSiteEntry();
  const { logEvent } = useAnalytics();
  const clubs = FEATURES.clubCalendar;
  return (
    <section id="impact" className="game-impact">
      <div className="game-photo">
        <Image
          src="/images/website/huddle.webp"
          fill
          sizes="(min-width: 760px) 42vw, 100vw"
          alt={useTranslations("homeAudience")("photoAlt")}
        />
        <svg aria-hidden="true" viewBox="0 0 390 390">
          <path d="M75 310Q240 428 336 265" strokeDasharray="9 10" />
          <path d="M328 255l17 16m-1-17-16 18" />
        </svg>
      </div>
      <div className="game-roles">
        <h2>
          {clubs ? (
            <>
              {t("group")} <em>{t("club")}</em>
            </>
          ) : (
            t("teamHeading")
          )}
        </h2>
        <div className="game-paths">
          {paths.map(({ intent, title, Icon }) => {
            if (!clubs && intent === "club") return null;
            const content = (
              <>
                <Icon aria-hidden size={32} strokeWidth={1.6} />
                <h3 id={`path-${intent}`}>
                  {t(title)}
                  {!limited && <ArrowUpRight aria-hidden size={21} />}
                </h3>
                <p id={`path-${intent}-detail`}>{t(`${intent}Body`)}</p>
              </>
            );
            return limited ? (
              <article key={intent}>{content}</article>
            ) : (
              <Link
                key={intent}
                className="press"
                href={managementHref(destination, intent)}
                aria-labelledby={`path-${intent}`}
                aria-describedby={`path-${intent}-detail`}
                onClick={() =>
                  logEvent("landing_cta_clicked", undefined, {
                    location: "impact",
                    destination,
                    intent,
                  })
                }
              >
                {content}
              </Link>
            );
          })}
        </div>
        {clubs && <p>{t("history")}</p>}
        {limited && <HomeAction location="impact" />}
      </div>
    </section>
  );
}
