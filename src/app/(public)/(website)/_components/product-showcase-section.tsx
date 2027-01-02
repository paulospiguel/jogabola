"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { BallMark } from "./ball-mark";
import { type MatchDay, MatchWeekScreen } from "./match-week-screens";
import { useScrollFrame } from "./use-scroll-frame";

const DAYS: readonly { key: MatchDay; photo: string }[] = [
  { key: "call", photo: "kick" },
  { key: "replies", photo: "field-mobile" },
  { key: "prepare", photo: "stadium" },
  { key: "play", photo: "field" },
  { key: "settle", photo: "bola" },
];
const PLAYING = DAYS.findIndex(day => day.key === "play");
const CLOCK_START = 32 * 60 + 14;

/** The example clock runs only while the game is the day on screen. */
function useMatchClock(running: boolean) {
  const [seconds, setSeconds] = useState(CLOCK_START);
  useEffect(() => {
    if (!running) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return seconds;
}

/** One week of a game, told day by day beside the matching product screen. */
export function ProductShowcaseSection() {
  const t = useTranslations("home.week");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const seconds = useMatchClock(active === PLAYING);

  useScrollFrame(() => {
    if (!list.current || !rail.current) return;
    const middle = innerHeight / 2;
    const days = [...list.current.querySelectorAll("li")];
    const passed = days.findLastIndex(
      day => day.getBoundingClientRect().top < middle,
    );
    setActive(Math.max(0, passed));
    const { top, height } = rail.current.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (middle - top) / (height || 1)));
    rail.current.style.setProperty("--p", progress.toFixed(4));
  });

  return (
    <section className="week" id="product" aria-labelledby="week-title">
      <div className="wrap">
        <h2 id="week-title">
          {t("lead")} <em>{t("accent")}</em>
        </h2>
        <p className="lead">{t("body")}</p>
      </div>
      <div className="track">
        <div className="days">
          <div className="rail" ref={rail} aria-hidden="true">
            <b />
            <BallMark />
          </div>
          <ol ref={list}>
            {DAYS.map(({ key, photo }) => (
              <li key={key}>
                <div className="inl on" aria-hidden="true">
                  <Image
                    src={`/images/website/${photo}.webp`}
                    alt=""
                    width={1376}
                    height={768}
                    sizes="(max-width: 1000px) 200vw, 1px"
                  />
                  <MatchWeekScreen day={key} seconds={seconds} />
                </div>
                <p className="when">{t(`days.${key}.when`)}</p>
                <h3>{t(`days.${key}.title`)}</h3>
                <p>{t(`days.${key}.body`)}</p>
                <p className="fact">{t(`days.${key}.fact`)}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="stage" aria-hidden="true">
          {DAYS.map(({ key, photo }, index) => (
            <Image
              key={key}
              className={cn("bk", index === active && "on")}
              src={`/images/website/${photo}.webp`}
              alt=""
              width={1376}
              height={768}
              sizes="(min-width: 1001px) 100vw, 1px"
            />
          ))}
          {DAYS.map(({ key }, index) => (
            <div key={key} className={cn("scr", index === active && "on")}>
              <MatchWeekScreen day={key} seconds={seconds} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
