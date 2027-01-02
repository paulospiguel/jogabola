"use client";
import { ArrowRight, CircleCheck, Clock } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { JbAvatar } from "@/components/arena/avatar";
import { FEATURES } from "@/lib/features";

const positions = [
  "GK",
  "DEF",
  "DEF",
  "DEF",
  "MID",
  "MID",
  "MID",
  "FWD",
  "FWD",
  "FWD",
] as const;
const tasks = ["availability", "costs", "roster"] as const;
export function ProductShowcaseSection() {
  const t = useTranslations("insideGame");
  const squad = useTranslations("arenaSquad");
  const product = useTranslations("homeProduct");
  const [task, setTask] = useState<(typeof tasks)[number]>("availability");
  const [expanded, setExpanded] = useState(false);
  const players = t.raw("players") as string[];
  const locale = useLocale();
  const currency = new Intl.NumberFormat(locale === "pt" ? "pt-PT" : locale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
  });
  const costs = task === "costs";
  const roster = task === "roster";
  return (
    <section id="product" className="game-product">
      <div className="game-picker">
        <h2>{t("who")}</h2>
        <p>{t(FEATURES.clubCalendar ? "intro" : "teamIntro")}</p>
        <fieldset aria-label={product("tabsAriaLabel")}>
          {tasks.map(tab => (
            <button
              type="button"
              className="press"
              key={tab}
              onClick={() => {
                setTask(tab);
                setExpanded(false);
              }}
              aria-pressed={tab === task}
            >
              {product(`tabs.${tab}`)}
            </button>
          ))}
        </fieldset>
      </div>
      <div className="game-preview">
        <article key={task} className="game-ticket" aria-live="polite">
          <header>
            <h3>{roster ? squad("title") : t("ticket")}</h3>
            {roster
              ? squad("stats.playerCount", { count: players.length })
              : t("venue")}
          </header>
          <div className="game-stadium">
            <Image
              src="/images/website/stadium.webp"
              fill
              sizes="(max-width: 520px) 90vw, 450px"
              alt=""
            />
            <svg aria-hidden="true" viewBox="0 0 340 142">
              <path strokeDasharray="7 6" d="M75 91C141 58 176 104 246 72" />
              <path d="M242 65l11 12m0-14-12 15" />
            </svg>
          </div>
          {!roster && (
            <>
              <div className="game-stats">
                {costs ? (
                  <>
                    <b>{currency.format(48)}</b>{" "}
                    <span>{t("each", { amount: currency.format(6) })}</span>
                  </>
                ) : (
                  <>
                    <span>
                      <b>8</b> {t("confirmed")}
                    </span>
                    <span>
                      <b>2</b> {t("waiting")}
                    </span>
                  </>
                )}
              </div>
              {costs ? (
                <p className="px-5 text-center text-sm">{t("split")}</p>
              ) : (
                <div className="game-progress">
                  <div />
                </div>
              )}
            </>
          )}
          <ul>
            {players.map((name, i) => {
              const confirmed = i !== 1 && i !== 9;
              if (
                (costs && !confirmed) ||
                (!costs && !roster && !expanded && i > 1)
              )
                return null;
              return (
                <li key={name}>
                  <JbAvatar
                    name={name}
                    size={32}
                    image={i === 1 ? "/images/tiago-avatar.webp" : undefined}
                  />
                  <strong>{name}</strong>
                  <span>
                    {roster ? (
                      squad(`positions.${positions[i]}`)
                    ) : costs ? (
                      currency.format(6)
                    ) : confirmed ? (
                      <>
                        <CircleCheck size={16} aria-hidden />
                        {t("yes")}
                      </>
                    ) : (
                      <>
                        <Clock size={15} aria-hidden />
                        {t("no")}
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          {task === "availability" && (
            <button
              type="button"
              className="press"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? t("hide") : t("show")}{" "}
              <ArrowRight size={16} aria-hidden />
            </button>
          )}
        </article>
        <p>{t("fiction")}</p>
      </div>
    </section>
  );
}
