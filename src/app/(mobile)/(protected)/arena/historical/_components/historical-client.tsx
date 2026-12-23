"use client";

import { motion } from "framer-motion";
import { useFormatter, useTranslations } from "next-intl";
import { ScreenHeader } from "@/components/arena/screen-header";
import { SEASON_STATUS } from "@/constants/season-status";
import { cn } from "@/lib/utils";
import {
  RECENT_RESULTS,
  RESULT_STYLE,
  SEASONS,
} from "../_fixtures/historical-mock";

export function HistoricalClient() {
  const format = useFormatter();
  const t = useTranslations("arenaHistorical");

  return (
    <div className="min-h-screen bg-arena-bg pb-24">
      <ScreenHeader title={t("title")} />

      <div className="jb-page">
        <div className="jb-page-inner space-y-5">
          <p className="rounded-[12px] border border-arena-warning/30 bg-arena-warning/10 px-3.5 py-2.5 text-xs font-semibold text-arena-warning">
            {t("demoNotice")}
          </p>

          <section>
            <div className="jb-kicker mb-3">{t("sections.seasons")}</div>

            <div className="grid gap-3.5 md:grid-cols-2">
              {SEASONS.map((s, i) => (
                <motion.div
                  key={s.year}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.2,
                    delay: i * 0.05,
                    ease: [0.4, 0, 0.2, 1],
                  }}
                  className={cn(
                    "jb-tier-card p-4",
                    s.champion
                      ? "jb-tier-highlight"
                      : s.status === SEASON_STATUS.ACTIVE
                        ? "jb-tier-primary"
                        : "jb-tier-neutral",
                  )}
                >
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-[15px] font-bold text-arena-text">
                        {s.year}
                      </span>
                      {s.champion && (
                        <span className="flex items-center gap-1 rounded-[4px] border border-arena-highlight/44 bg-arena-highlight/20 px-1.5 py-px text-xs font-extrabold text-arena-highlight">
                          🏆 {t("champion")}
                        </span>
                      )}
                    </div>
                    <span
                      className={cn(
                        "rounded-[6px] border px-2 py-px text-xs font-bold",
                        s.status === SEASON_STATUS.ACTIVE
                          ? "border-arena-primary/44 bg-arena-primary/15 text-arena-primary"
                          : "border-arena-border bg-arena-surface-el text-arena-text-muted",
                      )}
                    >
                      {t(`seasonStatus.${s.status}`)}
                    </span>
                  </div>

                  <div className="flex overflow-hidden rounded-[10px] bg-arena-surface-el">
                    {[
                      {
                        label: t("stats.pos"),
                        value: s.pos,
                        color:
                          s.pos === 1
                            ? "text-arena-highlight"
                            : s.pos <= 3
                              ? "text-arena-primary"
                              : "text-arena-text-sec",
                      },
                      {
                        label: t("stats.pts"),
                        value: s.pts,
                        color: "text-arena-text",
                      },
                      {
                        label: t("stats.v"),
                        value: s.v,
                        color: "text-arena-success",
                      },
                      {
                        label: t("stats.e"),
                        value: s.e,
                        color: "text-arena-warning",
                      },
                      {
                        label: t("stats.d"),
                        value: s.d,
                        color: "text-arena-danger",
                      },
                    ].map((stat, si) => (
                      <div
                        key={stat.label}
                        className={cn(
                          "flex flex-1 flex-col items-center py-2",
                          si < 4 ? "border-r border-arena-border" : "",
                        )}
                      >
                        <span
                          className={cn(
                            "font-display text-[14px] font-extrabold",
                            stat.color,
                          )}
                        >
                          {stat.value}
                        </span>
                        <span className="mt-0.5 text-xs font-semibold text-arena-text-muted">
                          {stat.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </section>

          <section>
            <div className="jb-kicker mb-3">{t("sections.recent")}</div>

            <div className="jb-card flex flex-col overflow-hidden">
              {RECENT_RESULTS.map((r, i) => {
                const style = RESULT_STYLE[r.r] ?? RESULT_STYLE.E;
                return (
                  <motion.div
                    key={`${r.date}-${r.opp}-${r.score}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{
                      duration: 0.18,
                      delay: i * 0.04,
                      ease: [0.4, 0, 0.2, 1],
                    }}
                    className={cn(
                      "flex items-center gap-3 bg-arena-surface px-3.5 py-2.5",
                      i < RECENT_RESULTS.length - 1
                        ? "border-b border-arena-border"
                        : "",
                    )}
                  >
                    <div
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-[7px]",
                        style.bg,
                      )}
                    >
                      <span
                        className={cn("text-xs font-extrabold", style.text)}
                      >
                        {t(
                          r.r === "V"
                            ? "stats.v"
                            : r.r === "E"
                              ? "stats.e"
                              : "stats.d",
                        )}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 wrap-anywhere">
                      <div className="text-[13px] font-semibold text-arena-text">
                        {r.opp}
                      </div>
                      <div className="mt-0.5 text-xs text-arena-text-muted">
                        {t(r.home ? "home" : "away")} ·{" "}
                        {format.dateTime(new Date(r.date), {
                          timeZone: "UTC",
                          day: "numeric",
                          month: "short",
                        })}
                      </div>
                    </div>
                    <span className="jb-stat-value text-[15px] text-arena-text">
                      {r.score}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
