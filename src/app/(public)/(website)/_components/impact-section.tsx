"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { type CSSProperties, useState } from "react";
import { cn } from "@/lib/utils";

const SEATS = [
  { key: "board", photo: "website/huddle", focus: "50% 45%" },
  {
    key: "coach",
    photo: "website/jb-hero-capitao-homem-4x5",
    focus: "50% 30%",
  },
  { key: "player", photo: "tiago", focus: "50% 15%" },
  { key: "guest", photo: "website/jb-chegada", focus: "86% 50%" },
] as const;
const FACTS = ["first", "second", "third"] as const;

/** The same game from four places: who sees and does what. */
export function ImpactSection() {
  const t = useTranslations("home.seats");
  const [open, setOpen] = useState<(typeof SEATS)[number]["key"]>("coach");
  return (
    <section className="who" id="impact" aria-labelledby="seats-title">
      <div className="wrap">
        <h2 id="seats-title">
          {t("lead")} <em>{t("accent")}</em>
        </h2>
        <p className="lead">{t("body")}</p>
      </div>
      <div className="panels">
        {SEATS.map(({ key, photo, focus }) => (
          <article
            key={key}
            className={cn("pan", key === open && "on")}
            style={{ "--o": focus } as CSSProperties}
          >
            <Image
              src={`/images/${photo}.webp`}
              alt=""
              width={1200}
              height={1200}
              sizes="(max-width: 1000px) 100vw, 60vw"
            />
            <button
              type="button"
              aria-expanded={key === open}
              aria-controls={`seat-${key}`}
              onClick={() => setOpen(key)}
            >
              <span>{t(`${key}.role`)}</span>
            </button>
            <div className="in" id={`seat-${key}`}>
              <h3>{t(`${key}.title`)}</h3>
              <p>{t(`${key}.body`)}</p>
              <dl>
                {FACTS.map(fact => (
                  <div key={fact}>
                    <dt>{t(`${key}.${fact}Label`)}</dt>
                    <dd>{t(`${key}.${fact}`)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
