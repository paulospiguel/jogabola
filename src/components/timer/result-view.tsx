"use client";

import { motion } from "framer-motion";
import { AlertCircle, CircleDot, Timer } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { useAnalytics } from "@/providers/analytics";
import { formatMinute } from "./format";
import { decodeResult } from "./share";
import { onColor } from "./team-color";

function buildResultKeys(
  prefix: string,
  items: Array<[string, number, string, string?]>,
): string[] {
  const occurrences = new Map<string, number>();
  return items.map(([side, min, name, extra]) => {
    const base = `${prefix}-${side}-${min}-${name}-${extra ?? ""}`;
    const count = (occurrences.get(base) ?? 0) + 1;
    occurrences.set(base, count);
    return `${base}-${count}`;
  });
}

export function ResultView({ data }: { data: string | null }) {
  const t = useTranslations("timerShared");
  const tResult = useTranslations("Tournament.result");
  const tTimerShowcase = useTranslations(
    "homePage.productShowcase.modules.timer",
  );
  const tGoals = useTranslations("arenaAthleteProfile.stats");
  const tCards = useTranslations("arenaSquad.view");
  const tSetup = useTranslations("timer.match.setup");
  const tMatchResult = useTranslations("timer.match.result");
  const { logEvent } = useAnalytics();
  const r = data ? decodeResult(data) : null;

  useEffect(() => {
    if (data) logEvent("timer_result_viewed");
  }, [data, logEvent]);

  const goalKeys = r ? buildResultKeys("goal", r.g) : [];
  const cardKeys = r ? buildResultKeys("card", r.k) : [];

  if (!r) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center justify-center px-4 text-center">
        <div className="grid size-16 place-items-center rounded-full border border-arena-border bg-arena-surface text-arena-text-sec">
          <AlertCircle aria-hidden="true" className="size-8" />
        </div>
        <h1 className="mt-4 font-sora text-xl font-extrabold text-arena-text">
          {tResult("invalidTitle")}
        </h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-arena-text-sec">
          {tMatchResult("invalidDescription")}
        </p>
        <Link
          href="/timer"
          className="btn-press mt-5 inline-flex min-h-11 items-center rounded-[10px] bg-arena-primary px-5 py-2.5 text-sm font-bold text-arena-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arena-primary"
        >
          {tTimerShowcase("ctaLabel")}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-4 px-4 py-8">
      <h1 className="sr-only">
        {tMatchResult("heading", {
          teamA: r.a.n,
          scoreA: r.sa,
          scoreB: r.sb,
          teamB: r.b.n,
        })}
      </h1>
      <div className="flex items-center gap-2.5">
        <span className="grid size-9 place-items-center rounded-xl bg-arena-primary/15 ring-1 ring-arena-primary/40">
          <Timer aria-hidden="true" size={18} className="text-arena-primary" />
        </span>
        <span className="text-xs font-bold uppercase tracking-wide text-arena-text-sec">
          JogaBola ·{" "}
          {r.t === "jogo" ? tSetup("types.match") : tSetup("types.training")}
        </span>
      </div>

      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 240, damping: 20 }}
        className="flex items-center justify-center gap-4 rounded-[20px] border border-arena-border bg-arena-surface py-7"
      >
        <div className="flex flex-col items-center gap-1.5">
          <span
            className="grid size-11 place-items-center rounded-xl text-base font-extrabold"
            style={{ background: r.a.c, color: onColor(r.a.c) }}
          >
            {r.a.n.slice(0, 1).toUpperCase()}
          </span>
          <span className="max-w-[88px] truncate text-sm font-bold text-arena-text-sec">
            {r.a.n}
          </span>
        </div>
        <span className="font-sora text-5xl font-extrabold tabular-nums text-arena-text">
          {r.sa}
          <span className="px-1 text-arena-text-sec">-</span>
          {r.sb}
        </span>
        <div className="flex flex-col items-center gap-1.5">
          <span
            className="grid size-11 place-items-center rounded-xl text-base font-extrabold"
            style={{ background: r.b.c, color: onColor(r.b.c) }}
          >
            {r.b.n.slice(0, 1).toUpperCase()}
          </span>
          <span className="max-w-[88px] truncate text-sm font-bold text-arena-text-sec">
            {r.b.n}
          </span>
        </div>
      </motion.div>

      {r.g.length > 0 && (
        <section className="flex flex-col gap-1.5 rounded-[16px] border border-arena-border bg-arena-surface p-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-arena-text-sec">
            {tGoals("goals")}
          </h2>
          {r.g.map(([side, min, name, assist], idx) => (
            <div
              key={goalKeys[idx]}
              className="flex items-center gap-2 text-sm"
            >
              <span className="w-8 font-mono text-xs text-arena-text-sec">
                {formatMinute(min * 60)}
              </span>
              <CircleDot
                aria-hidden="true"
                size={14}
                className="shrink-0 text-arena-text-sec"
              />
              <span className="font-semibold text-arena-text">{name}</span>
              {assist && (
                <span className="text-xs text-arena-info">
                  {tMatchResult("assistShort", { name: assist })}
                </span>
              )}
              <span
                className="ml-auto max-w-[110px] truncate text-xs font-bold"
                style={{ color: side === "A" ? r.a.c : r.b.c }}
              >
                {side === "A" ? r.a.n : r.b.n}
              </span>
            </div>
          ))}
        </section>
      )}

      {r.k.length > 0 && (
        <section className="flex flex-col gap-1.5 rounded-[16px] border border-arena-border bg-arena-surface p-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-arena-text-sec">
            {tCards("cards")}
          </h2>
          {r.k.map(([side, min, name, color], idx) => (
            <div
              key={cardKeys[idx]}
              className="flex items-center gap-2 text-sm"
            >
              <span className="w-8 font-mono text-xs text-arena-text-sec">
                {formatMinute(min * 60)}
              </span>
              <span
                aria-hidden="true"
                className={`h-4 w-2.5 rounded-[2px] ${
                  color === "red" ? "bg-arena-danger" : "bg-arena-highlight"
                }`}
              />
              <span className="font-semibold text-arena-text">{name}</span>
              <span
                className="ml-auto max-w-[110px] truncate text-xs font-bold"
                style={{ color: side === "A" ? r.a.c : r.b.c }}
              >
                {side === "A" ? r.a.n : r.b.n}
              </span>
            </div>
          ))}
        </section>
      )}

      <Link
        data-testid="timer-result-cta"
        href="/auth?utm_source=timer&utm_medium=share&utm_campaign=resultado"
        onClick={() => {
          logEvent("timer_cta_clicked");
          logEvent("growth_cta_clicked", undefined, {
            origin: "timer_result",
            action: "create_team",
          });
        }}
        className="btn-press mt-2 flex min-h-11 flex-col items-center rounded-[14px] bg-arena-primary px-4 py-3.5 text-center"
      >
        <span className="font-extrabold text-arena-on-primary">{t("cta")}</span>
        <span className="text-xs font-semibold text-arena-on-primary/70">
          {t("ctaHint")}
        </span>
      </Link>
      <Link
        href="/timer"
        className="btn-press flex min-h-11 items-center justify-center rounded-[14px] border border-arena-border py-3 text-sm font-bold text-arena-text-sec"
      >
        {tMatchResult("createMine")}
      </Link>
    </main>
  );
}
