"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

/** Fictional season. `at` places the game on the calendar line. */
const TEAMS = [
  {
    key: "senior",
    line: 70,
    fixtures: [
      { at: 150, opponent: "serra", cup: "regional", date: "2026-09-12" },
      { at: 290, opponent: "vale", cup: "winter", date: "2026-10-10" },
      { at: 430, opponent: "ponte", cup: "winter", date: "2026-11-14" },
      { at: 640, opponent: "rio", cup: "winter", date: "2027-01-09" },
      { at: 800, opponent: "vale", cup: "winter", date: "2027-02-20" },
      { at: 1010, opponent: "serra", cup: "regional", date: "2027-04-17" },
    ],
  },
  {
    key: "youth",
    line: 160,
    fixtures: [
      { at: 220, opponent: "monte", cup: "autumn", date: "2026-09-26" },
      { at: 360, opponent: "vila", cup: "autumn", date: "2026-10-31" },
      { at: 690, opponent: "monte", cup: "junior", date: "2027-01-23" },
      { at: 880, opponent: "ponte", cup: "junior", date: "2027-03-13" },
    ],
  },
  {
    key: "women",
    line: 250,
    fixtures: [
      { at: 340, opponent: "cais", cup: "winter", date: "2026-10-24" },
      { at: 500, opponent: "novo", cup: "winter", date: "2026-11-28" },
      { at: 740, opponent: "cais", cup: "winter", date: "2027-02-06" },
      { at: 950, opponent: "rio", cup: "regional", date: "2027-04-03" },
    ],
  },
] as const;

/** The example is frozen in the winter break, whatever today's date is. */
const EXAMPLE_TODAY = "2026-12-20";
const MONTHS = [8, 9, 10, 11, 12, 13, 14, 15] as const;
const RULES = ["own", "one", "coach"] as const;

type TeamKey = (typeof TEAMS)[number]["key"];

function nextFixture(team: (typeof TEAMS)[number]) {
  return team.fixtures.findIndex(({ date }) => date > EXAMPLE_TODAY);
}

export function ClubSection() {
  const t = useTranslations("home.club");
  const locale = useLocale();
  const [focus, setFocus] = useState<TeamKey | null>(null);
  const [selected, setSelected] = useState({ team: 0, fixture: 3 });
  const dates = useMemo(() => {
    const language = locale === "pt" ? "pt-PT" : locale;
    const options = { timeZone: "UTC" } as const;
    return {
      day: new Intl.DateTimeFormat(language, {
        ...options,
        day: "numeric",
        month: "long",
      }),
      month: new Intl.DateTimeFormat(language, { ...options, month: "short" }),
    };
  }, [locale]);
  const team = TEAMS[selected.team];
  const fixture = team.fixtures[selected.fixture];

  function highlight(key: TeamKey | null) {
    setFocus(key);
    const index = TEAMS.findIndex(item => item.key === key);
    if (index >= 0)
      setSelected({ team: index, fixture: nextFixture(TEAMS[index]) });
  }

  return (
    <section className="club" id="club" aria-labelledby="club-title">
      <div className="wrap">
        <div className="hd">
          <h2 id="club-title">
            {t("lead")} <em>{t("accent")}</em>
          </h2>
          <p className="lead">{t("body")}</p>
        </div>
        <div className="season">
          <header>
            <b>{t("season")}</b>
            {/* biome-ignore lint/a11y/useSemanticElements: toggle buttons, not form fields. */}
            <div className="pick" role="group" aria-label={t("pick")}>
              {[null, ...TEAMS.map(({ key }) => key)].map(key => (
                <button
                  key={key ?? "all"}
                  type="button"
                  className="press"
                  aria-pressed={focus === key}
                  onClick={() => highlight(key)}
                >
                  {key ? t(`teams.${key}`) : t("all")}
                </button>
              ))}
            </div>
          </header>
          <div className="map">
            {/* biome-ignore lint/a11y/useSemanticElements: an SVG drawing groups its own controls. */}
            <svg viewBox="0 0 1100 290" role="group" aria-label={t("map")}>
              {MONTHS.map((month, index) => (
                <g key={month}>
                  <text x={135 + index * 122} y="18">
                    {dates.month.format(new Date(Date.UTC(2026, month, 1)))}
                  </text>
                  <path d={`M${128 + index * 122} 6V280`} stroke="#ffffff14" />
                </g>
              ))}
              {TEAMS.map((item, teamIndex) => (
                <g
                  key={item.key}
                  className={cn(
                    "gr",
                    focus && (focus === item.key ? "hl" : "dim"),
                  )}
                >
                  <path className="ln" d={`M120 ${item.line}H1090`} />
                  <text className="nm" x="0" y={item.line + 7}>
                    {t(`teams.${item.key}`)}
                  </text>
                  {item.fixtures.map((game, index) => {
                    const next = nextFixture(item) === index;
                    const active =
                      selected.team === teamIndex && selected.fixture === index;
                    const select = () =>
                      setSelected({ team: teamIndex, fixture: index });
                    return (
                      // biome-ignore lint/a11y/useSemanticElements: HTML buttons cannot live inside SVG.
                      <g
                        key={game.date}
                        role="button"
                        tabIndex={0}
                        aria-pressed={active}
                        aria-label={t("fixture", {
                          team: t(`teams.${item.key}`),
                          opponent: t(`opponents.${game.opponent}`),
                          date: dates.day.format(new Date(game.date)),
                        })}
                        className={cn("fx", active && "sel")}
                        onClick={select}
                        onKeyDown={event => {
                          if (event.key !== "Enter" && event.key !== " ")
                            return;
                          event.preventDefault();
                          select();
                        }}
                      >
                        <circle
                          className="hit"
                          cx={game.at}
                          cy={item.line}
                          r="22"
                        />
                        <circle
                          className={cn(
                            game.date <= EXAMPLE_TODAY && "played",
                            next && "next",
                          )}
                          cx={game.at}
                          cy={item.line}
                          r={next ? 12 : 9}
                        />
                      </g>
                    );
                  })}
                </g>
              ))}
            </svg>
          </div>
          <div className="detail" aria-live="polite">
            <b>
              {t(`teams.${team.key}`)} – {t(`opponents.${fixture.opponent}`)}
            </b>
            <span>{t(`cups.${fixture.cup}`)}</span>
            <span>{dates.day.format(new Date(fixture.date))}</span>
            <span>
              {t(fixture.date <= EXAMPLE_TODAY ? "played" : "scheduled")}
            </span>
          </div>
        </div>
        <p className="fic">{t("fiction")}</p>
        <div className="rules">
          {RULES.map(rule => (
            <div key={rule}>
              <h3>{t(`rules.${rule}.title`)}</h3>
              <p>{t(`rules.${rule}.body`)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
