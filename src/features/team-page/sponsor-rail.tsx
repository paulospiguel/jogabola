"use client";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { PageData } from "./model";
import s from "./sponsor-rail.module.css";

export function SponsorRail({
  sponsors,
  onView,
}: {
  sponsors: PageData["partners"];
  onView: () => void;
}) {
  const t = useTranslations("teamPage");
  const [paused, setPaused] = useState(false);
  const moving = sponsors.length > 1;
  const brands = sponsors.map((item, i) => (
    <li key={`${item.name}-${i}`}>
      {item.logo ? (
        <img decoding="async" src={item.logo} alt={item.name} />
      ) : (
        <b>{item.name}</b>
      )}
      <span>{item.role || t(item.position)}</span>
    </li>
  ));
  return (
    <section className={s.rail} aria-label={t("supporters")}>
      <div className={s.heading}>
        <h2>{t("supporters")}</h2>
        <div>
          {moving && (
            <button
              type="button"
              className={`press ${s.toggle}`}
              aria-label={t(paused ? "resumeRail" : "pauseRail")}
              onClick={() => setPaused(v => !v)}
            >
              {paused ? <Play size={17} /> : <Pause size={17} />}
            </button>
          )}
          <button type="button" className="press" onClick={onView}>
            {t("all")}
            <ArrowUpRight size={17} />
          </button>
        </div>
      </div>
      <div
        className={s.window}
        data-moving={moving}
        data-paused={paused}
        style={{ animationDuration: `${Math.max(22, sponsors.length * 5)}s` }}
      >
        <ul>{brands}</ul>
        {moving && <ul aria-hidden="true">{brands}</ul>}
      </div>
    </section>
  );
}
