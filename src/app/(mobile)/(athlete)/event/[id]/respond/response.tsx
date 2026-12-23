"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import {
  confirmUserAttendance,
  upsertAttendance,
} from "@/actions/attendance.actions";
import { Button } from "@/components/ui/button";

interface Props {
  choice: "yes" | "no";
  eventHref: string;
  eventId: number;
  userId: string;
  shareToken?: string;
}

export function CallupResponse({
  choice,
  eventId,
  eventHref,
  userId,
  shareToken,
}: Props) {
  const t = useTranslations("callupWorkflow");
  const [state, setState] = useState<
    "ready" | "sending" | "saved" | "reserve" | "failed"
  >("ready");
  const [position, setPosition] = useState<number | null>(null);

  async function submit() {
    setState("sending");
    try {
      if (choice === "yes") {
        const result = await confirmUserAttendance(eventId, {
          requireInvitation: true,
          shareToken,
        });
        if (result.success && result.status === "reserve") {
          setPosition(result.waitlistPosition ?? null);
          setState("reserve");
          return;
        }
        setState(result.success ? "saved" : "failed");
        return;
      }
      const result = await upsertAttendance({
        matchSessionId: eventId,
        playerId: userId,
        status: "unavailable",
        requireInvitation: true,
        shareToken,
      });
      setState(result.success ? "saved" : "failed");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="mt-4 space-y-4">
      {state === "ready" || state === "sending" ? (
        <>
          <p className="text-arena-text-sec">{t("respondIntro")}</p>
          <Button
            type="button"
            className="press min-h-11 w-full"
            loading={state === "sending"}
            disabled={state === "sending"}
            onClick={() => void submit()}
          >
            {t(choice === "yes" ? "respondGoing" : "respondNotGoing")}
          </Button>
        </>
      ) : (
        <p
          role={state === "failed" ? "alert" : "status"}
          className="text-arena-text-sec"
        >
          {state === "failed"
            ? t("responseUnavailable")
            : position !== null
              ? t("waitlistPosition", { position })
              : t("responseSaved")}
        </p>
      )}
      <Link
        href={eventHref}
        className="press inline-flex min-h-11 items-center text-arena-primary"
      >
        {t("openEvent")}
      </Link>
    </div>
  );
}
