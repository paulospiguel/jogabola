"use client";

import { ArrowRight, Check, Clock3, RotateCcw, Sparkles } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { SecretaryDraft } from "../_components/secretary-draft";

const stages = ["request", "replies", "followUp"] as const;
type Stage = (typeof stages)[number];

// Same fictional five-a-side game and order as the homepage and its video.
function MatchPitch({ stage }: { stage: Stage }) {
  const match = useTranslations("insideGame");
  const players = match.raw("players") as string[];

  return (
    <div className="demo-field" aria-hidden="true">
      <svg
        aria-hidden="true"
        viewBox="0 0 400 208"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
      >
        <rect x="12" y="12" width="376" height="184" rx="2" />
        <path d="M200 12v184M12 53h55v102H12M388 53h-55v102h55M12 79h18v50H12M388 79h-18v50h18" />
        <circle cx="200" cy="104" r="36" />
        <circle cx="200" cy="104" r="3" fill="currentColor" />
        <path d="M67 82a26 26 0 0 1 0 44 M333 82a26 26 0 0 0 0 44" />
      </svg>
      {players.map((name, index) => {
        const waiting = index === 9 || (index === 1 && stage === "replies");
        const state =
          stage === "request" ? "invited" : waiting ? "pending" : "confirmed";
        return (
          <span key={name} data-state={state}>
            {name
              .split(" ")
              .map(part => part[0])
              .join("")}
            {state === "confirmed" && <Check size={14} strokeWidth={3} />}
            {state === "pending" && <Clock3 size={15} strokeWidth={2.5} />}
          </span>
        );
      })}
    </div>
  );
}

function Simulation() {
  const t = useTranslations("touchline.secretary");
  const demo = useTranslations("homeSecretary.demo");
  const match = useTranslations("insideGame");
  const [stage, setStage] = useState<Stage>("request");
  const [edits, setEdits] = useState<Partial<Record<Stage, string>>>({});
  const draft =
    stage === "request"
      ? t("opening")
      : demo(stage === "replies" ? "maybeDraft" : "yesDraft");
  const isLast = stage === "followUp";
  const next = stages[(stages.indexOf(stage) + 1) % stages.length];
  const NextIcon = isLast ? RotateCcw : ArrowRight;

  return (
    <>
      <fieldset aria-label={t("steps")} className="demo-stages">
        {stages.map((step, index) => (
          <button
            key={step}
            type="button"
            className="press"
            aria-pressed={step === stage}
            aria-controls="secretary-scene"
            onClick={() => setStage(step)}
          >
            <span aria-hidden>{index + 1}</span> {t(`${step}.label`)}
          </button>
        ))}
      </fieldset>
      <div id="secretary-scene">
        <div className="demo-lineup">
          <div className="demo-fixture">
            <strong>{match("ticket")}</strong>
            <span>{match("venue")}</span>
          </div>
          <MatchPitch stage={stage} />
          <p>
            <strong>{t(`${stage}.count`)}</strong>
            <span>{t(`${stage}.remaining`)}</span>
          </p>
        </div>
        <div className="demo-analysis">
          <div aria-live="polite" aria-atomic="true">
            <span className="sr-only">
              {t(`${stage}.count`)}. {t(`${stage}.remaining`)}
            </span>
            <h3 key={stage}>
              <Sparkles size={23} aria-hidden />
              {t(`${stage}.title`)}
            </h3>
            <p>{t(`${stage}.read`)}</p>
          </div>
          <SecretaryDraft
            key={stage}
            draft={edits[stage] ?? draft}
            onDone={message => setEdits({ ...edits, [stage]: message })}
          />
          <button
            className="site-cta press"
            type="button"
            onClick={() => {
              if (isLast) setEdits({});
              setStage(next);
            }}
          >
            {t(`${stage}.action`)}
            <NextIcon size={18} aria-hidden />
          </button>
          <small id="pilot-notice">{demo("preview")}</small>
        </div>
      </div>
    </>
  );
}

export function CallupDemo() {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <section
      className="secretary-demo"
      id="evolution"
      aria-labelledby="demo-heading"
    >
      <p className="site-label">{t("touchline.sample")}</p>
      <h2 id="demo-heading">{t("insideGame.who")}</h2>
      <Simulation key={locale} />
    </section>
  );
}
