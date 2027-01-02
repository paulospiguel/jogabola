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

function hasPlace(status: string | null) {
  return (
    status === ATTENDANCE_STATUS.CONFIRMED ||
    status === ATTENDANCE_STATUS.RESERVE
  );
}

function SettledAnswer({
  status,
  position,
}: {
  status: string | null;
  position: number | null;
}) {
  const t = useTranslations("callupWorkflow");
  const ticket = useTranslations("ticket");
  const answer = personalResponseLabel(status);
  const label =
    answer === "presenceConfirmed"
      ? "confirmed"
      : answer === "personal.waiting"
        ? "reserve"
        : "absent";
  return (
    <output className="block font-bold">
      {position !== null ? t("waitlistPosition", { position }) : ticket(label)}
    </output>
  );
}

function AnswerPrompt({
  choice,
  event,
  status,
  sending,
  onSubmit,
}: Pick<Props, "choice" | "event"> & {
  status: string | null;
  sending: boolean;
  onSubmit: () => void;
}) {
  const t = useTranslations("callupWorkflow");
  // Giving up a place goes through the cancellation dialog first.
  const givesUpPlace = choice === "no" && hasPlace(status);
  const button = (
    <Button
      type="button"
      className="press min-h-11 w-full"
      loading={sending}
      disabled={sending}
      onClick={givesUpPlace ? undefined : onSubmit}
    >
      {t(choice === "yes" ? "respondGoing" : "respondNotGoing")}
    </Button>
  );
  if (givesUpPlace)
    return (
      <>
        <p className="text-arena-text-sec">{t("respondGiveUp")}</p>
        <AttendanceChange
          waiting={status === ATTENDANCE_STATUS.RESERVE}
          event={event}
          onDecline={onSubmit}
        >
          {button}
        </AttendanceChange>
      </>
    );
  return (
    <>
      <p className="text-arena-text-sec">
        {t(choice === "yes" ? "respondIntro" : "respondDeclineIntro")}
      </p>
      {button}
    </>
  );
}

export function CallupResponse({
  choice,
  event,
  eventHref,
  userId,
  initialStatus,
}: Props) {
  const t = useTranslations("callupWorkflow");
  const rsvp = useTranslations("athleteRsvp");
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [position, setPosition] = useState<number | null>(null);

  const holdsPlace = hasPlace(status);
  const settled =
    choice === "yes"
      ? holdsPlace
      : personalResponseLabel(status) === "personal.absent";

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

  const owes = status === ATTENDANCE_STATUS.CONFIRMED && event.priceCents > 0;

  return (
    <div className="mt-4 space-y-4">
      {settled ? (
        <SettledAnswer status={status} position={position} />
      ) : (
        <AnswerPrompt
          choice={choice}
          event={event}
          status={status}
          sending={sending}
          onSubmit={() => void submit()}
        />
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
