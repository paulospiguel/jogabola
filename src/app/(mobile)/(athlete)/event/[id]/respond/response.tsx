"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import {
  cancelUserAttendance,
  confirmUserAttendance,
  upsertAttendance,
} from "@/actions/attendance.actions";
import { AttendanceChange } from "@/components/arena/attendance-ticket";
import { Button } from "@/components/ui/button";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { personalResponseLabel } from "@/lib/arena-personal-response";
import { getAttendanceErrorMessage } from "../_utils/athlete-rsvp-errors";

interface Props {
  choice: "yes" | "no";
  event: {
    id: number;
    slug: string | null;
    startDate: Date | string;
    priceCents: number;
    currency: string;
    cancellationFineCents?: number;
    rosterPriorityHours?: number | null;
  };
  eventHref: string;
  userId: string;
  initialStatus: string | null;
}

export function CallupResponse({
  choice,
  event,
  eventHref,
  userId,
  initialStatus,
}: Props) {
  const t = useTranslations("callupWorkflow");
  const ticket = useTranslations("ticket");
  const rsvp = useTranslations("athleteRsvp");
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [position, setPosition] = useState<number | null>(null);

  const answer = personalResponseLabel(status);
  const holdsPlace =
    status === ATTENDANCE_STATUS.CONFIRMED ||
    status === ATTENDANCE_STATUS.RESERVE;
  const settled = choice === "yes" ? holdsPlace : answer === "personal.absent";

  async function submit() {
    setSending(true);
    setError("");
    try {
      if (choice === "yes") {
        const result = await confirmUserAttendance(event.id, {
          requireInvitation: true,
          shareToken: event.slug ?? undefined,
        });
        if (!result.success) return fail(result.error);
        setPosition(result.waitlistPosition ?? null);
        setStatus(result.status);
        return;
      }
      const result = holdsPlace
        ? await cancelUserAttendance(event.id)
        : await upsertAttendance({
            matchSessionId: event.id,
            playerId: userId,
            status: "unavailable",
            requireInvitation: true,
            shareToken: event.slug ?? undefined,
          });
      if (!result.success)
        return fail(
          typeof result.error === "string" ? result.error : result.error.code,
        );
      setStatus("unavailable");
      if ("lostAccess" in result && result.lostAccess)
        router.replace(`/arena/my-games?cancelled=${event.id}`);
    } catch {
      fail();
    } finally {
      setSending(false);
    }
  }

  function fail(code?: string) {
    setError(
      code === "EVENT_NOT_FOUND"
        ? t("responseOtherAccount")
        : getAttendanceErrorMessage(
            rsvp,
            code,
            t("responseFailed"),
            event.rosterPriorityHours ?? undefined,
          ),
    );
  }

  const button = (
    <Button
      type="button"
      className="press min-h-11 w-full"
      loading={sending}
      disabled={sending}
      onClick={choice === "no" && holdsPlace ? undefined : () => void submit()}
    >
      {t(choice === "yes" ? "respondGoing" : "respondNotGoing")}
    </Button>
  );
  const owes = status === ATTENDANCE_STATUS.CONFIRMED && event.priceCents > 0;

  return (
    <div className="mt-4 space-y-4">
      {settled ? (
        <output className="block font-bold">
          {position !== null
            ? t("waitlistPosition", { position })
            : ticket(
                answer === "presenceConfirmed"
                  ? "confirmed"
                  : answer === "personal.waiting"
                    ? "reserve"
                    : "absent",
              )}
        </output>
      ) : (
        <>
          <p className="text-arena-text-sec">
            {t(
              choice === "yes"
                ? "respondIntro"
                : holdsPlace
                  ? "respondGiveUp"
                  : "respondDeclineIntro",
            )}
          </p>
          {choice === "no" && holdsPlace ? (
            <AttendanceChange
              waiting={status === ATTENDANCE_STATUS.RESERVE}
              event={event}
              onDecline={() => void submit()}
            >
              {button}
            </AttendanceChange>
          ) : (
            button
          )}
        </>
      )}
      {error && (
        <p role="alert" className="font-semibold text-arena-danger">
          {error}
        </p>
      )}
      <Link
        href={owes ? `${eventHref}?openPayment=1` : eventHref}
        className="press inline-flex min-h-11 items-center font-semibold text-arena-primary"
      >
        {t(owes ? "openPayment" : "openEvent")}
      </Link>
    </div>
  );
}
