"use client";

import { Check, Copy, RefreshCw, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Loader } from "@/components/ui/loader";
import type { useEventAttendance } from "@/hooks/use-event-attendance";
import { filterUnanswered } from "@/lib/arena-personal-response";

type Refetch = ReturnType<typeof useEventAttendance>["refetch"];
type Snapshot = {
  title: string;
  slug: string | null;
  players: { id: string; name: string }[];
};

async function reviewList(refetch: Refetch): Promise<Snapshot | null> {
  const { data } = await refetch({ throwOnError: true });
  const message = data?.management?.reminder;
  if (!data || !message || data.isRosterHidden) return null;
  return {
    ...message,
    players: filterUnanswered(data.pending).map(({ id, name }) => ({
      id,
      name,
    })),
  };
}

export function EventReminder({
  eventId,
  refetch,
  onClose,
}: {
  eventId: number;
  refetch: Refetch;
  onClose: () => void;
}) {
  const t = useTranslations("arenaEventDetail.callup");
  const list = useTranslations("arenaEventDetail.lists");
  const c = useTranslations("callups");
  const common = useTranslations("common");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [state, setState] = useState<
    | "loading"
    | "ready"
    | "changed"
    | "checking"
    | "copied"
    | "copyError"
    | "failed"
    | "closed"
  >("loading");
  const active = useRef(false);
  const scroller = useRef<HTMLDivElement>(null);
  const busy = state === "checking" || state === "loading";
  const players = snapshot?.players ?? [];
  const invitation = snapshot ? t("reminder", { title: snapshot.title }) : "";
  const url = snapshot
    ? new URL(`/event/${snapshot.slug || eventId}`, window.location.origin).href
    : "";

  useEffect(() => {
    let cancelled = false;
    active.current = true;
    reviewList(refetch)
      .then(data => {
        if (cancelled) return;
        setSnapshot(data);
        setState(data ? "ready" : "closed");
      })
      .catch(() => {
        if (!cancelled) setState("failed");
      });
    return () => {
      active.current = false;
      cancelled = true;
    };
  }, [refetch]);

  async function checkAndCopy() {
    if (busy) return;
    setState("checking");
    try {
      const latest = await reviewList(refetch);
      if (!active.current) return;
      if (!latest || JSON.stringify(latest) !== JSON.stringify(snapshot)) {
        setSnapshot(latest);
        setState(!latest ? "closed" : snapshot ? "changed" : "ready");
        scroller.current?.scrollTo(0, 0);
        return;
      }
    } catch {
      if (active.current) {
        setSnapshot(null);
        setState("failed");
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(`${invitation}\n${url}`);
      setState("copied");
    } catch {
      setState("copyError");
    }
  }

  return (
    <BottomSheet title={t("review")} onClose={onClose}>
      <div
        ref={scroller}
        className="fixture-reminder min-h-0 overflow-y-auto overscroll-contain wrap-anywhere text-sm text-arena-text-sec"
        aria-busy={busy}
      >
        {state === "loading" && (
          <output className="flex items-center gap-2">
            <Loader />
            {list("loading")}
          </output>
        )}
        {state === "failed" && <p role="alert">{c("reviewFailed")}</p>}
        {state === "closed" && <p role="alert">{c("reviewClosed")}</p>}
        {snapshot && !players.length && (
          <output className="flex items-center gap-2">
            <Users aria-hidden size={18} />
            {list("noUnanswered")}
          </output>
        )}
        {snapshot && players.length > 0 && (
          <>
            {state === "changed" && (
              <p
                role="alert"
                className="mb-3 rounded-xl border border-arena-border bg-arena-surface-el p-3 text-arena-text"
              >
                {c("reviewChanged")}
              </p>
            )}
            <p className="mb-2 flex items-center gap-2 font-bold text-arena-text">
              <Users aria-hidden size={17} />
              {t("unanswered", { count: players.length })}
            </p>
            <ul className="mb-4 flex flex-wrap gap-1.5">
              {players.map(player => (
                <li
                  className="rounded-lg bg-arena-surface-el px-2.5 py-1"
                  key={player.id}
                >
                  {player.name}
                </li>
              ))}
            </ul>
            <div className="select-text whitespace-pre-wrap rounded-xl border border-arena-border bg-arena-surface p-4 text-base text-arena-text">
              <strong>{invitation}</strong>
              {"\n"}
              <span className="text-sm text-arena-text-sec">{url}</span>
            </div>
            <p className="mt-3">{c("copy")}</p>
          </>
        )}
        {(players.length > 0 || state === "failed" || state === "checking") && (
          <button
            type="button"
            className="press mt-4 flex items-center justify-center gap-2 min-h-12 w-full rounded-xl bg-arena-primary px-2 font-bold text-arena-on-primary"
            disabled={busy}
            aria-busy={busy}
            onClick={checkAndCopy}
          >
            {busy ? (
              <Loader />
            ) : state === "failed" ? (
              <RefreshCw size={18} aria-hidden />
            ) : state === "copied" ? (
              <Check size={18} aria-hidden />
            ) : (
              <Copy size={18} aria-hidden />
            )}
            {state === "failed"
              ? common("retry")
              : busy
                ? c("reviewChecking")
                : t("copy")}
          </button>
        )}
        <output className="block text-center text-arena-text empty:hidden pt-2">
          {(state === "copied" || state === "copyError") && t(state)}
        </output>
      </div>
    </BottomSheet>
  );
}
