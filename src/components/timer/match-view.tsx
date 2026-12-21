"use client";

import { AlertCircle, ChevronLeft, Flag } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { TournamentDecisionSheet } from "@/components/tournament/tournament-decision-sheet";
import { finalizeTournamentMatch } from "@/components/tournament/tournament-match-bridge";
import type { DecisionMethod } from "@/components/tournament/types";
import { Loader } from "@/components/ui/loader";
import { useAnalytics } from "@/providers/analytics";
import { EventTimeline } from "./event-timeline";
import { uid } from "./format";
import { LogCardSheet } from "./log-card-sheet";
import { LogGoalSheet } from "./log-goal-sheet";
import { MatchControls } from "./match-controls";
import { NEW_MATCH_SETUP_HREF } from "./navigation";
import { Scoreboard } from "./scoreboard";
import { SummaryModal } from "./summary-modal";
import { TimerRing } from "./timer-ring";
import type { Player, TeamSide } from "./types";
import { deriveClock, score, useLiveMatch } from "./use-match-store";
import { useWakeLock } from "./use-wake-lock";

export function MatchView({ id }: { id: string }) {
  const router = useRouter();
  const tournamentId = useSearchParams().get("tournament");
  const t = useTranslations("Tournament.match");
  const tCommon = useTranslations("common");
  const tSetup = useTranslations("timer.match.setup");
  const tView = useTranslations("timer.match.view");
  const { logEvent } = useAnalytics();
  const { match, now, actions } = useLiveMatch(id);
  useWakeLock(match?.state.status === "running");
  const [goalSide, setGoalSide] = useState<TeamSide | null>(null);
  const [cardSide, setCardSide] = useState<TeamSide | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);
  const finalizeLockRef = useRef(false);
  const autoOpenedKeyRef = useRef<string | null>(null);

  const scoreA = match ? score(match).A : 0;
  const scoreB = match ? score(match).B : 0;

  // Each ended match opens its appropriate completion UI only once.
  useEffect(() => {
    if (match?.state.status !== "ended") return;
    const endedKey = `${tournamentId ?? "standalone"}:${match.id}`;
    if (autoOpenedKeyRef.current === endedKey) return;
    autoOpenedKeyRef.current = endedKey;

    if (!tournamentId) {
      setSummaryOpen(true);
    } else if (scoreA === scoreB) {
      setDecisionOpen(true);
    }
  }, [match?.id, match?.state.status, scoreA, scoreB, tournamentId]);

  async function finalizeAndReturn(
    winnerSide: TeamSide,
    decisionMethod?: DecisionMethod,
  ) {
    if (!match || !tournamentId || finalizeLockRef.current) return;

    finalizeLockRef.current = true;
    setNavigating(true);
    setFinalizeError(null);
    try {
      const nextId = await finalizeTournamentMatch(
        tournamentId,
        match,
        winnerSide,
        decisionMethod,
      );
      router.push(`/timer/tournament/${nextId}`);
    } catch {
      setFinalizeError(t("finalizeError"));
    } finally {
      finalizeLockRef.current = false;
      setNavigating(false);
    }
  }

  if (match === null) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center justify-center px-4 text-center">
        <div className="grid size-16 place-items-center rounded-full border border-arena-border bg-arena-surface text-arena-text-sec">
          <AlertCircle aria-hidden="true" className="size-8" />
        </div>
        <h1 className="mt-4 font-sora text-xl font-extrabold text-arena-text">
          {tView("notFoundTitle")}
        </h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-arena-text-sec">
          {tView("notFoundDescription")}
        </p>
        <button
          type="button"
          onClick={() => router.push("/timer")}
          className="btn-press mt-5 inline-flex min-h-11 items-center rounded-[10px] bg-arena-primary px-5 py-2.5 text-sm font-bold text-arena-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arena-primary"
        >
          {tView("backToStart")}
        </button>
      </main>
    );
  }

  const clock = deriveClock(match, now);
  const s = score(match);
  const running = match.state.status === "running";
  const urgent =
    running &&
    !clock.inStoppage &&
    match.config.periodLenSec - clock.elapsed <= 60;
  const isLastPeriod = match.state.period >= match.config.periods;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-4 px-4 pb-8">
      <h1 className="sr-only">
        {tView("heading", {
          teamA: match.teams.A.name,
          teamB: match.teams.B.name,
        })}
      </h1>
      <header className="flex items-center justify-between pt-5">
        <button
          type="button"
          aria-label={tCommon("back")}
          onClick={() =>
            router.push(
              tournamentId ? `/timer/tournament/${tournamentId}` : "/timer",
            )
          }
          className="grid size-9 place-items-center rounded-lg border border-arena-border bg-arena-surface text-arena-text-sec"
        >
          <ChevronLeft size={18} />
        </button>
        <span className="rounded-full bg-arena-surface px-3 py-1 text-xs font-bold text-arena-text-sec">
          {match.type === "jogo"
            ? tSetup("types.match")
            : tSetup("types.training")}
        </span>
        <span className="w-9" />
      </header>

      <TimerRing
        mainSec={clock.mainSec}
        stoppageSec={clock.stoppageSec}
        inStoppage={clock.inStoppage}
        progress={clock.progress}
        mode={match.config.mode}
        running={running}
        urgent={urgent}
      />

      <Scoreboard
        teamA={match.teams.A}
        teamB={match.teams.B}
        scoreA={s.A}
        scoreB={s.B}
        period={match.state.period}
        periods={match.config.periods}
      />

      {match.state.status === "ended" && !summaryOpen && !decisionOpen && (
        <div className="flex flex-col items-center gap-2 rounded-[16px] border border-arena-border bg-arena-surface/60 px-4 py-5 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-arena-primary/15">
            <Flag size={18} className="text-arena-primary" />
          </span>
          <p className="text-sm font-extrabold text-arena-text">
            {t("endedTitle")}
          </p>
          <p className="text-xs text-arena-text-sec">{t("endedDescription")}</p>
          {tournamentId ? (
            <button
              type="button"
              disabled={navigating}
              aria-busy={navigating}
              onClick={() => finalizeAndReturn(s.A > s.B ? "A" : "B")}
              className="btn-press mt-1 rounded-[10px] bg-arena-primary px-4 py-2 text-xs font-bold text-arena-on-primary disabled:opacity-50"
            >
              {navigating && (
                <Loader className="mr-1.5 inline size-3.5 align-text-bottom" />
              )}
              {navigating ? t("continuing") : t("continueTournament")}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSummaryOpen(true)}
              className="btn-press mt-1 rounded-[10px] bg-arena-primary px-4 py-2 text-xs font-bold text-arena-on-primary"
            >
              {t("viewSummary")}
            </button>
          )}
          {finalizeError && (
            <p role="alert" className="text-xs text-arena-danger">
              {finalizeError}
            </p>
          )}
        </div>
      )}

      <MatchControls
        status={match.state.status}
        isLastPeriod={isLastPeriod}
        teamA={match.teams.A}
        teamB={match.teams.B}
        onToggle={actions.toggle}
        onNext={actions.nextPeriod}
        onRestart={actions.restart}
        onEnd={() => {
          logEvent("timer_match_ended", undefined, { type: match.type });
          actions.endMatch();
        }}
        onGoal={setGoalSide}
        onCard={setCardSide}
      />

      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-bold uppercase tracking-wide text-arena-text-sec">
          {tView("eventsTitle")}
        </h2>
        <EventTimeline match={match} onRemove={actions.removeEvent} />
      </section>

      {goalSide && (
        <LogGoalSheet
          team={match.teams[goalSide]}
          onConfirm={(playerId, assistId) =>
            actions.addGoal(goalSide, playerId, assistId)
          }
          onAddPlayer={name => {
            const p: Player = { id: uid(), name };
            actions.addPlayerToTeam(goalSide, p);
            return p;
          }}
          onClose={() => setGoalSide(null)}
        />
      )}
      {cardSide && (
        <LogCardSheet
          team={match.teams[cardSide]}
          onConfirm={(playerId, card) =>
            actions.addCard(cardSide, playerId, card)
          }
          onAddPlayer={name => {
            const p: Player = { id: uid(), name };
            actions.addPlayerToTeam(cardSide, p);
            return p;
          }}
          onClose={() => setCardSide(null)}
        />
      )}
      {summaryOpen && (
        <SummaryModal
          match={match}
          onClose={() => setSummaryOpen(false)}
          onHome={() => router.push("/timer")}
          onNewGame={() => router.push(NEW_MATCH_SETUP_HREF)}
        />
      )}
      {decisionOpen && tournamentId && (
        <TournamentDecisionSheet
          teamA={match.teams.A}
          teamB={match.teams.B}
          disabled={navigating}
          error={finalizeError}
          onChoose={finalizeAndReturn}
        />
      )}
    </main>
  );
}
