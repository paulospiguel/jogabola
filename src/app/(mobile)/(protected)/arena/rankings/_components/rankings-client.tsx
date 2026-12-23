"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { JbAvatar } from "@/components/arena/avatar";
import { ScreenHeader } from "@/components/arena/screen-header";
import { cn } from "@/lib/utils";
import {
  LIGA_STANDINGS,
  TOP_ASSISTS,
  TOP_SCORERS,
} from "../_fixtures/rankings-mock";

type Tab = "league" | "scorers" | "assists";

const stagger = {
  container: { animate: { transition: { staggerChildren: 0.03 } } },
  item: {
    initial: { opacity: 0, y: 6 },
    animate: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.18, ease: [0.4, 0, 0.2, 1] },
    },
  },
};

export function RankingsClient() {
  const t = useTranslations("arenaRankings");
  const reduceMotion = useReducedMotion();
  const [tab, setTab] = useState<Tab>("league");

  const tabs: { id: Tab; label: string }[] = [
    { id: "league", label: t("tabs.league") },
    { id: "scorers", label: t("tabs.scorers") },
    { id: "assists", label: t("tabs.assists") },
  ];

  return (
    <div className="min-h-screen bg-arena-bg pb-24">
      <ScreenHeader title={t("title")} />

      <div className="jb-page">
        <div className="jb-page-inner space-y-4">
          <p className="rounded-[12px] border border-arena-warning/30 bg-arena-warning/10 px-3.5 py-2.5 text-xs font-semibold text-arena-warning">
            {t("demoNotice")}
          </p>

          <section className="jb-esports-panel">
            <div className="grid grid-cols-[0.7fr_1.15fr_1.15fr] gap-1 border-b border-arena-border p-2 sm:grid-cols-3">
              {tabs.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={tab === id}
                  onClick={() => setTab(id)}
                  className={cn(
                    "press min-h-11 rounded-lg px-1 py-2 text-[13px] font-bold wrap-anywhere",
                    tab === id
                      ? "bg-arena-primary text-arena-on-primary"
                      : "text-arena-text-sec hover:bg-arena-surface-el",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <motion.ol
              key={tab}
              aria-label={t(`tabs.${tab}`)}
              className="divide-y divide-arena-border tabular-nums"
              variants={stagger.container}
              initial={reduceMotion ? false : "initial"}
              animate="animate"
            >
              {tab === "league"
                ? LIGA_STANDINGS.map(team => (
                    <motion.li
                      key={team.name}
                      variants={stagger.item}
                      className={cn(
                        "grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 px-3 py-3 sm:grid-cols-[2rem_minmax(0,1fr)_40%_4rem] sm:gap-x-4 sm:px-5 sm:py-4",
                        team.own && "bg-arena-primary/10",
                      )}
                    >
                      <span className="jb-stat-value text-center text-arena-text-muted">
                        {team.pos}
                      </span>
                      <span className="flex flex-wrap items-center gap-1.5 text-sm font-bold wrap-anywhere text-arena-text">
                        {team.name}
                        {team.own && (
                          <span className="rounded-md bg-arena-primary px-1.5 py-0.5 text-xs font-extrabold text-arena-on-primary">
                            {t("table.myTeamBadge")}
                          </span>
                        )}
                      </span>
                      <dl className="col-span-2 col-start-2 row-start-2 grid grid-cols-4 gap-1 text-xs sm:col-span-1 sm:col-start-3 sm:row-start-1">
                        {(["j", "v", "e", "d"] as const).map(field => (
                          <div
                            key={field}
                            className="flex flex-wrap items-baseline gap-1 sm:justify-center"
                          >
                            <dt className="text-arena-text-muted">
                              {t(`table.headers.${field}`)}
                            </dt>
                            <dd className="font-bold text-arena-text-sec">
                              {team[field]}
                            </dd>
                          </div>
                        ))}
                      </dl>
                      <span className="col-start-3 row-start-1 text-right text-xs font-semibold text-arena-text-sec sm:col-start-4">
                        <strong className="jb-stat-value text-lg text-arena-text">
                          {team.pts}
                        </strong>{" "}
                        {t("table.headers.pts")}
                      </span>
                    </motion.li>
                  ))
                : (tab === "scorers" ? TOP_SCORERS : TOP_ASSISTS).map(
                    (player, index) => (
                      <motion.li
                        key={player.id}
                        variants={stagger.item}
                        className="flex items-center gap-2 px-3 py-3 sm:gap-4 sm:px-5"
                      >
                        <span className="jb-stat-value w-5 text-center text-arena-text-muted">
                          {index + 1}
                        </span>
                        <JbAvatar name={player.name} size={34} />
                        <div className="min-w-0 flex-1 wrap-anywhere">
                          <p className="text-sm font-bold text-arena-text">
                            {player.name}
                          </p>
                          <p className="text-xs text-arena-text-muted">
                            {t(`positions.${player.role}`)}
                          </p>
                        </div>
                        <div className="text-right">
                          <strong className="jb-stat-value text-lg text-arena-text">
                            {"goals" in player ? player.goals : player.assists}
                          </strong>
                          <p className="text-xs text-arena-text-sec">
                            {t(
                              tab === "scorers"
                                ? "stats.goals"
                                : "stats.assists",
                            )}
                          </p>
                        </div>
                      </motion.li>
                    ),
                  )}
            </motion.ol>
          </section>
        </div>
      </div>
    </div>
  );
}
