"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { FREE_PLAN_LIMITS, PLAN_PRICING } from "@/constants/plans";
import { cn } from "@/lib/utils";
import { useEuros } from "./use-euros";
import { useScrollFrame } from "./use-scroll-frame";

const QUESTIONS = [
  "cost",
  "club",
  "players",
  "later",
  "privacy",
  "ai",
  "paid",
] as const;
type Question = (typeof QUESTIONS)[number];

/** Questions on the tunnel wall: a short answer first, the detail below it. */
export function FaqSection() {
  const t = useTranslations("home.faq");
  const euros = useEuros();
  const [open, setOpen] = useState<Question>("cost");
  const section = useRef<HTMLElement>(null);

  // The tunnel opens slowly towards the pitch as the section goes by.
  useScrollFrame(() => {
    const box = section.current;
    if (!box) return;
    const { top, height } = box.getBoundingClientRect();
    const passed = (innerHeight - top) / (innerHeight + height);
    box.style.setProperty("--z", Math.min(1, Math.max(0, passed)).toFixed(3));
  });

  function short(question: Question) {
    return question === "cost"
      ? euros(PLAN_PRICING.free.monthlyEur)
      : t(`${question}.short`);
  }
  function answer(question: Question) {
    return question === "cost"
      ? t("cost.answer", {
          teams: FREE_PLAN_LIMITS.maxTeams,
          players: FREE_PLAN_LIMITS.maxPlayersPerTeam,
          events: FREE_PLAN_LIMITS.maxEventsPerMonth,
        })
      : t(`${question}.answer`);
  }

  return (
    <section ref={section} className="faq" id="faq" aria-labelledby="faq-title">
      <Image
        src="/images/website/tunel.webp"
        alt=""
        width={1376}
        height={768}
        sizes="(max-width: 1000px) 750px, 100vw"
      />
      <div className="wrap">
        <h2 id="faq-title">{t("title")}</h2>
        <ul className="qs">
          {QUESTIONS.map(question => (
            <li key={question}>
              <button
                type="button"
                aria-expanded={question === open}
                aria-controls={`answer-${question}`}
                onClick={() => setOpen(question)}
              >
                {t(`${question}.question`)}
              </button>
              <div
                id={`answer-${question}`}
                className={cn("ans", question === open && "on")}
              >
                <strong className={cn(short(question).length > 9 && "long")}>
                  {short(question)}
                </strong>
                <p>{answer(question)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
