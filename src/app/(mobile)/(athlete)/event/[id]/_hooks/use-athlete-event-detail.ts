"use client";

import { useRef, useState } from "react";
import {
  cancelUserAttendance,
  confirmUserAttendance,
  upsertAttendance,
} from "@/actions/attendance.actions";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { useArenaTask } from "@/hooks/use-arena-task";

interface UseAthleteEventDetailOptions {
  eventId: number;
  userId: string;
  initialMyStatus: string | null;
  priceCents: number;
  rosterOnly?: boolean;
  t: (key: string) => string;
  refetch: () => void;
}

export function useAthleteEventDetail({
  eventId,
  userId,
  initialMyStatus,
  priceCents,
  t,
  refetch,
}: UseAthleteEventDetailOptions) {
  const trackTask = useArenaTask("attendance", eventId);

  const [myStatus, setMyStatus] = useState<string | null>(initialMyStatus);
  const [guestReservationId, setGuestReservationId] = useState<number | null>(
    null,
  );
  const [showRsvpSheet, setShowRsvpSheet] = useState(false);
  const [resumePayment, setResumePayment] = useState(false);
  const submitting = useRef(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");

  function handleAttendanceSuccess(status: string, reservationId?: number) {
    if (reservationId && !userId) {
      setGuestReservationId(reservationId);
    }
    setMyStatus(status);
    setShowRsvpSheet(false);
    void refetch();
  }

  async function handleConfirm(isCancelled: boolean) {
    if (isCancelled || submitting.current) return;
    setActionError("");

    if (!userId || (priceCents && priceCents > 0)) {
      setResumePayment(false);
      setShowRsvpSheet(true);
      return;
    }

    submitting.current = true;
    setActionLoading(true);
    trackTask("first_action");
    const res = await confirmUserAttendance(eventId).catch(() => null);
    trackTask(res?.success ? "completed" : "error");
    if (res?.success) {
      handleAttendanceSuccess(res.status ?? ATTENDANCE_STATUS.CONFIRMED);
    } else if (res?.error === "EVENT_ROSTER_ONLY") {
      setActionError(t("rosterOnlyError"));
    } else if (res?.error === "EVENT_ENDED") {
      setActionError(t("errors.eventEnded"));
    } else {
      setActionError(t("errors.confirmAttendance"));
    }
    submitting.current = false;
    setActionLoading(false);
  }

  async function handleDecline() {
    if (!userId || submitting.current) return;
    submitting.current = true;
    setActionLoading(true);
    setActionError("");
    trackTask("first_action");
    try {
      const result = await upsertAttendance({
        matchSessionId: eventId,
        playerId: userId,
        status: "unavailable",
      });
      if (!result.success) {
        trackTask("error");
        setActionError(t("errors.cancelAttendance"));
        return;
      }
      setMyStatus("unavailable");
      trackTask("completed");
      void refetch();
    } catch {
      trackTask("error");
      setActionError(t("errors.cancelAttendance"));
    } finally {
      submitting.current = false;
      setActionLoading(false);
    }
  }

  async function handleCancel() {
    if (submitting.current) return;
    setActionError("");
    submitting.current = true;
    setActionLoading(true);
    const res = await cancelUserAttendance(eventId).catch(() => null);
    if (res?.success) {
      setMyStatus(null);
      void refetch();
    } else {
      setActionError(t("errors.cancelAttendance"));
    }
    submitting.current = false;
    setActionLoading(false);
  }

  return {
    myStatus,
    guestReservationId,
    showRsvpSheet,
    setShowRsvpSheet,
    resumePayment,
    setResumePayment,
    actionLoading,
    actionError,
    handleAttendanceSuccess,
    handleConfirm,
    handleCancel,
    handleDecline,
  };
}
