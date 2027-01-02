"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { HomeAction } from "./home-action";
import { useAutoAdvance } from "./use-auto-advance";

const SQUADS = ["mixed", "women", "youth", "men"] as const;

/** The closing ticket shows a different kind of team until someone picks one. */
export function GameClosing() {
  const t = useTranslations("home.closing");
  const box = useRef<HTMLDivElement>(null);
  const { index, choose } = useAutoAdvance(box, SQUADS.length, 4500);
  return (
    <section className="end-t" aria-labelledby="closing-title">
      <div className="wrap" ref={box}>
        {/* biome-ignore lint/a11y/useSemanticElements: toggle buttons, not form fields. */}
        <div className="imgpick" role="group" aria-label={t("who")}>
          <span>{t("who")}</span>
          {SQUADS.map((squad, position) => (
            <button
              key={squad}
              type="button"
              className="press"
              aria-pressed={position === index}
              onClick={() => choose(position)}
            >
              {t(squad)}
            </button>
          ))}
        </div>
        <div className="ticket">
          <div className="l">
            <h2 id="closing-title">
              {t("lead")} <em>{t("accent")}</em>
            </h2>
            <p>{t("body")}</p>
            <HomeAction location="final_primary" />
          </div>
          <div className="r">
            {SQUADS.map((squad, position) => (
              <Image
                key={squad}
                className={cn(position === index && "on")}
                src={`/images/website/team-${squad}.webp`}
                alt={t(`${squad}Alt`)}
                aria-hidden={position !== index}
                width={1376}
                height={768}
                sizes="(max-width: 1000px) 100vw, 60vw"
              />
            ))}
          </div>
        </div>
        <p className="free">
          {t("pitch")}
          <Link className="lnk press" href="/timer">
            {t("timer")}
            <ArrowRight className="i" aria-hidden />
          </Link>
        </p>
      </div>
    </section>
  );
}
