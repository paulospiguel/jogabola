"use client";

import { useQuery } from "@tanstack/react-query";
import { Bell, Copy, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import {
  reviewCallupReminder,
  sendCallupReminder,
} from "@/actions/event-callups.actions";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";

interface Props {
  eventId: number;
  slug: string | null;
  onClose: () => void;
}

export function EventReminder({ eventId, slug, onClose }: Props) {
  const t = useTranslations("callupWorkflow");
  const list = useTranslations("arenaEventDetail.callup");
  const c = useTranslations("callups");
  const common = useTranslations("common");
  const [state, setState] = useState<
    "ready" | "sending" | "changed" | "failed" | "copied" | "copyError"
  >("ready");
  const [sent, setSent] = useState<number>();
  const { data, isPending, isFetching, isError, refetch } = useQuery({
    queryKey: ["event", eventId, "reminder-review"],
    queryFn: async () => {
      const result = await reviewCallupReminder({ eventId });
      if (!result.success) throw new Error(result.error.code);
      return result.data;
    },
    retry: false,
    staleTime: 0,
    refetchOnMount: "always",
  });
  const busy = state === "sending" || isFetching;
  const players = data?.recipients ?? [];
  const preview = data ? t("reminderBody", { title: data.title }) : "";

  async function send() {
    if (!data || busy) return;
    setState("sending");
    try {
      const result = await sendCallupReminder({
        eventId,
        reviewedIds: data.recipients.map(player => player.id),
        reviewedTitle: data.title,
      });
      if (result.success) {
        setSent(result.data.count);
        setState("ready");
      } else if (result.error.code === "REVIEW_CHANGED") {
        await refetch();
        setState("changed");
      } else {
        setState("failed");
      }
    } catch {
      setState("failed");
    }
  }

  async function copy() {
    try {
      const url = new URL(`/event/${slug || eventId}`, window.location.origin)
        .href;
      await navigator.clipboard.writeText(`${preview}\n${url}`);
      setState("copied");
    } catch {
      setState("copyError");
    }
  }

  return (
    <BottomSheet title={t("remind")} onClose={onClose}>
      <div
        className="fixture-reminder min-h-0 overflow-y-auto overscroll-contain wrap-anywhere text-arena-body text-arena-text-sec"
        aria-busy={busy}
      >
        {isPending && <Loader />}
        {isError && (
          <>
            <p role="alert">{c("reviewFailed")}</p>
            <Button
              className="press mt-3"
              type="button"
              onClick={() => void refetch()}
            >
              {common("retry")}
            </Button>
          </>
        )}
        {sent !== undefined ? (
          <output>{t("reminderSent", { count: sent })}</output>
        ) : (
          data &&
          !isError &&
          (players.length ? (
            <>
              {state === "changed" && (
                <p role="alert" className="mb-3">
                  {c("reviewChanged")}
                </p>
              )}
              {state === "failed" && (
                <p role="alert" className="mb-3 text-arena-danger">
                  {c("reviewFailed")}
                </p>
              )}
              <p>{t("reminderIntro")}</p>
              <p className="my-3 flex items-center gap-2 font-bold text-arena-text">
                <Users aria-hidden size={17} />
                {list("unanswered", { count: players.length })}
              </p>
              <ul className="mb-4 flex flex-wrap gap-1.5">
                {players.map(player => (
                  <li
                    className="rounded-arena-control bg-arena-surface-el px-2.5 py-1"
                    key={player.id}
                  >
                    {player.name || t("participant")}
                  </li>
                ))}
              </ul>
              <p className="rounded-arena-control border border-arena-border bg-arena-surface p-4 text-arena-section text-arena-text">
                {preview}
              </p>
              <Button
                type="button"
                className="press mt-4 w-full"
                disabled={busy}
                loading={state === "sending"}
                onClick={() => void send()}
              >
                <Bell size={17} aria-hidden />
                {t("remind")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="press mt-2 w-full"
                disabled={busy}
                onClick={() => void copy()}
              >
                <Copy size={17} aria-hidden />
                {list("copy")}
              </Button>
              {(state === "copyError" || state === "copied") && (
                <output className="block text-center">{list(state)}</output>
              )}
            </>
          ) : (
            <output>{t("noneToRemind")}</output>
          ))
        )}
      </div>
    </BottomSheet>
  );
}
