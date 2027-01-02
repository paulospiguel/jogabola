"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CircleDot,
  Plus,
  Target,
  Timer,
  Trash2,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useReducer, useState } from "react";
import { useAnalytics } from "@/providers/analytics";
import { formatMatchDate, uid } from "./format";
import {
  createSetupNavigationState,
  reduceSetupNavigationState,
  shouldOpenSetup,
  TIMER_HUB_HREF,
} from "./navigation";
import { SetupDrawer } from "./setup-drawer";
import type { Match, MatchConfig, MatchType, Team } from "./types";
import {
  createMatch,
  deleteMatch,
  loadStandaloneMatches,
  saveTeam,
  score,
  upsertMatch,
} from "./use-match-store";

const STATUS_CLASS: Record<Match["state"]["status"], string> = {
  idle: "bg-arena-surface-el text-arena-text-sec",
  running: "bg-arena-primary/15 text-arena-primary",
  paused: "bg-arena-warning/15 text-arena-warning",
  ended: "bg-arena-surface-el text-arena-text-sec",
};

function MatchCard({
  match,
  onOpen,
  onDelete,
}: {
  match: Match;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const locale = useLocale();
  const tHub = useTranslations("timer.hub");
  const tScoreboard = useTranslations("timer.match.scoreboard");
  const tControls = useTranslations("timer.match.controls");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!confirmDelete) return;

    const timeoutId = window.setTimeout(() => setConfirmDelete(false), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [confirmDelete]);

  const s = score(match);
  const statusCls = STATUS_CLASS[match.state.status];
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className="group flex items-center gap-3 rounded-[16px] border border-arena-border bg-arena-surface p-3 transition-colors hover:border-arena-primary/40 hover:bg-arena-surface-el"
    >
      <button
        type="button"
        onClick={onOpen}
        className="flex flex-1 items-center gap-3 text-left"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-arena-surface-el text-arena-text-sec">
          {match.type === "jogo" ? <Trophy size={18} /> : <Target size={18} />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-bold text-arena-text">
            {match.teams.A.name}{" "}
            <span className="text-arena-text-sec">{tScoreboard("vs")}</span>{" "}
            {match.teams.B.name}
          </span>
          <span className="mt-1 flex items-center gap-2">
            <span
              className={`w-fit rounded-full px-2 py-0.5 text-2xs font-bold ${statusCls}`}
            >
              {tHub(`status.${match.state.status}`)}
            </span>
            <span className="text-2xs text-arena-text-sec">
              {formatMatchDate(match.createdAt, Date.now(), {
                today: tHub("today"),
                yesterday: tHub("yesterday"),
                locale,
              })}
            </span>
          </span>
        </div>
        <span className="font-sora text-xl font-extrabold tabular-nums text-arena-text">
          {s.A}-{s.B}
        </span>
      </button>
      <button
        type="button"
        aria-label={
          confirmDelete ? tHub("confirmDeleteAria") : tHub("deleteAria")
        }
        onClick={() => {
          if (confirmDelete) {
            onDelete();
            return;
          }
          setConfirmDelete(true);
        }}
        onBlur={() => setConfirmDelete(false)}
        className={`btn-press min-h-11 min-w-11 shrink-0 transition ${
          confirmDelete
            ? "rounded-lg bg-arena-danger px-2.5 py-2 text-xs font-bold text-white"
            : "rounded-lg p-2 text-arena-text-sec opacity-60 hover:text-arena-danger hover:opacity-100"
        }`}
      >
        {confirmDelete ? tControls("yes") : <Trash2 size={16} />}
      </button>
    </motion.div>
  );
}

export function HubView() {
  const growth = useTranslations("growth");
  const tCommon = useTranslations("common");
  const tNav = useTranslations("arenaNav");
  const tHeader = useTranslations("header");
  const tHub = useTranslations("timer.hub");
  const router = useRouter();
  const searchParams = useSearchParams();
  const openSetupFromUrl = shouldOpenSetup(searchParams);
  const { logEvent } = useAnalytics();
  const [matches, setMatches] = useState<Match[]>([]);
  const [setupNavigation, dispatchSetupNavigation] = useReducer(
    reduceSetupNavigationState,
    undefined,
    createSetupNavigationState,
  );

  useEffect(() => {
    dispatchSetupNavigation({
      type: "url_changed",
      requested: openSetupFromUrl,
    });
  }, [openSetupFromUrl]);

  useEffect(() => {
    setMatches(loadStandaloneMatches());
  }, []);

  function handleCreate(
    type: MatchType,
    teamA: Team,
    teamB: Team,
    config: MatchConfig,
  ) {
    const match = createMatch(type, teamA, teamB, config);
    logEvent("timer_match_created", undefined, { type });
    upsertMatch(match);
    for (const t of [teamA, teamB]) {
      if (t.players.length > 0) {
        saveTeam({
          id: uid(),
          name: t.name,
          color: t.color,
          players: t.players,
        });
      }
    }
    dispatchSetupNavigation({ type: "close" });
    router.push(`/timer/match/${match.id}`);
  }

  function remove(id: string) {
    deleteMatch(id);
    setMatches(loadStandaloneMatches());
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 pb-10 lg:max-w-5xl lg:px-8">
      <nav aria-label={tHeader("arena")} className="flex items-center pt-4">
        <Link
          href="/arena"
          className="press inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-arena-border bg-arena-surface px-3 py-2 text-xs font-bold text-arena-text-sec transition-colors hover:border-arena-primary/40 hover:text-arena-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arena-primary"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>
            {tCommon("back")} · {tHeader("arena")}
          </span>
        </Link>
      </nav>

      <div className="lg:grid lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start lg:gap-10">
        <div className="lg:sticky lg:top-6 lg:flex lg:flex-col">
          <header className="flex flex-col items-start justify-between gap-3 pt-3 pb-5 min-[380px]:flex-row min-[380px]:items-center">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-arena-primary/15 ring-1 ring-arena-primary/40">
                <Timer
                  aria-hidden="true"
                  size={20}
                  className="text-arena-primary"
                />
              </span>
              <div className="flex min-w-0 flex-col">
                <h1 className="break-words font-sora text-xl font-extrabold leading-none text-arena-text">
                  {tNav("timer")}
                </h1>
                <span className="mt-1 block text-sm leading-5 text-arena-text-sec">
                  {tHub("subtitle")}
                </span>
              </div>
            </div>
            <Link
              href="/timer/tournament"
              className="press flex min-h-11 shrink-0 items-center gap-1.5 rounded-[10px] border border-arena-border bg-arena-surface px-3 py-2 text-xs font-bold text-arena-text-sec transition-colors hover:border-arena-primary/40 hover:text-arena-primary"
            >
              <Trophy aria-hidden="true" size={14} /> {tHub("tournaments")}
            </Link>
          </header>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => dispatchSetupNavigation({ type: "open" })}
            className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-arena-primary py-4 font-extrabold text-arena-on-primary focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-arena-primary"
          >
            <Plus size={20} /> {tHub("newMatch")}
          </motion.button>
        </div>

        <section className="mt-7 flex flex-col gap-2.5 lg:mt-3 lg:grid lg:grid-cols-2 lg:content-start lg:gap-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-arena-text-sec lg:col-span-2">
            {tHub("recent")}
          </h2>
          {matches.length === 0 ? (
            <div className="rounded-[16px] border border-arena-border border-dashed bg-arena-surface/40 px-4 py-10 text-center lg:col-span-2">
              <CircleDot size={32} className="mx-auto text-arena-text-sec" />
              <p className="mt-2 text-sm font-semibold text-arena-text">
                {tHub("emptyTitle")}
              </p>
              <p className="mt-1 text-xs text-arena-text-sec">
                {tHub("emptyDescription")}
              </p>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {matches.map(m => (
                <MatchCard
                  key={m.id}
                  match={m}
                  onOpen={() => router.push(`/timer/match/${m.id}`)}
                  onDelete={() => remove(m.id)}
                />
              ))}
            </AnimatePresence>
          )}
        </section>
      </div>

      <Link
        href="/auth?next=%2Fonboarding%3Fintent%3Dteam"
        className="press mt-4 flex min-h-11 items-center justify-center rounded-xl border border-arena-border px-4 font-semibold text-arena-primary"
        onClick={() =>
          logEvent("growth_cta_clicked", undefined, {
            origin: "timer_hub",
            action: "create_team",
          })
        }
      >
        {growth("createTeam")}
      </Link>

      {setupNavigation.isOpen && (
        <SetupDrawer
          onClose={() => {
            dispatchSetupNavigation({ type: "close" });
            if (openSetupFromUrl) router.replace(TIMER_HUB_HREF);
          }}
          onCreate={handleCreate}
        />
      )}
    </div>
  );
}
