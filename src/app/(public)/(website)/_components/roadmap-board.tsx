"use client";

import { Bot, FileText, type LucideIcon, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type CSSProperties, useRef } from "react";
import { BallMark } from "./ball-mark";
import { LIVE_FEATURES } from "./roadmap-features";
import { useAutoAdvance } from "./use-auto-advance";
import "./roadmap-board.css";

type Feature = (typeof LIVE_FEATURES)[number];

function place({ wide, tall }: Feature) {
  return {
    "--x": `${wide[0]}%`,
    "--y": `${wide[1]}%`,
    "--mx": `${tall[0]}%`,
    "--my": `${tall[1]}%`,
  } as CSSProperties;
}

function Passes({ layout }: { layout: "wide" | "tall" }) {
  return (
    <svg className={`passes ${layout}`} aria-hidden="true">
      {LIVE_FEATURES.map((from, index) => {
        const to = LIVE_FEATURES[(index + 1) % LIVE_FEATURES.length];
        return (
          <line
            key={from.key}
            x1={`${from[layout][0]}%`}
            y1={`${from[layout][1]}%`}
            x2={`${to[layout][0]}%`}
            y2={`${to[layout][1]}%`}
          />
        );
      })}
    </svg>
  );
}

function Substitute({
  icon: Icon,
  warming,
  name,
  state,
  body,
  link,
}: {
  icon: LucideIcon;
  warming?: boolean;
  name: string;
  state: string;
  body?: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="sub">
      <i className={warming ? "jog" : undefined}>
        <Icon className="i" aria-hidden />
      </i>
      <div>
        <b>{name}</b>
        <small>{state}</small>
        {body && <p>{body}</p>}
        {link && (
          <Link className="lnk press" href={link.href}>
            {link.label}
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * The roadmap as a tactics board: what is live plays, what is being built warms
 * up and ideas wait on the bench. `detailed` adds the text of the full page.
 */
export function RoadmapBoard({ detailed = false }: { detailed?: boolean }) {
  const t = useTranslations("home.roadmap");
  const state = useTranslations("touchline");
  const site = useTranslations();
  const field = useRef<HTMLDivElement>(null);
  const { index, chosen, choose } = useAutoAdvance(
    field,
    LIVE_FEATURES.length,
    4200,
  );
  const current = LIVE_FEATURES[index];
  const Heading = detailed ? "h2" : "h3";

  return (
    <div className="board">
      <div className="field" ref={field}>
        <Heading>
          {t("pitch")} <small>{state("live")}</small>
        </Heading>
        <div className="pitch">
          <svg
            className="lines wide"
            viewBox="0 0 900 520"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M450 0V520M0 120H120V400H0M900 120H780V400H900" />
          </svg>
          <svg
            className="lines tall"
            viewBox="0 0 900 520"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 260H900M250 0V90H650V0M250 520V430H650V520" />
          </svg>
          <i className="circ" aria-hidden="true" />
          <Passes layout="wide" />
          <Passes layout="tall" />
          {LIVE_FEATURES.map((feature, position) => (
            <button
              key={feature.key}
              type="button"
              className="pc press"
              aria-pressed={position === index}
              style={place(feature)}
              onClick={() => choose(position)}
            >
              <i>
                <feature.icon className="i" aria-hidden />
              </i>
              <b>{t(`live.${feature.key}.name`)}</b>
            </button>
          ))}
          <BallMark className="pball" style={place(current)} />
        </div>
        <p className="say" aria-live={chosen ? "polite" : "off"}>
          <b>{t(`live.${current.key}.name`)}.</b>{" "}
          {t(`live.${current.key}.body`)}
        </p>
      </div>
      <div className="side">
        <div className="warm">
          <Heading>{t("warm")}</Heading>
          <Substitute
            warming
            icon={Bot}
            name={site("homePage.nav.evolution")}
            state={state("development")}
            body={state("assistant")}
            link={
              detailed
                ? { href: "/ai-secretary", label: site("homeSecretary.learn") }
                : undefined
            }
          />
          <Substitute
            warming
            icon={Trophy}
            name={state("tiersTitle")}
            state={state("early")}
            body={state("tiers")}
            link={
              detailed
                ? { href: "/pricing", label: site("homePlans.grow.cta") }
                : undefined
            }
          />
        </div>
        <div className="bench">
          <Heading>{t("bench")}</Heading>
          <Substitute
            icon={FileText}
            name={state("reportsTitle")}
            state={state("planned")}
            body={detailed ? state("reports") : undefined}
          />
          <Substitute
            icon={Users}
            name={state("leaguesTitle")}
            state={state("study")}
            body={detailed ? state("leagues") : undefined}
          />
          <svg
            className="seat"
            viewBox="0 0 400 34"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 5H400M0 13H400M34 13V34M366 13V34" />
          </svg>
        </div>
      </div>
    </div>
  );
}
