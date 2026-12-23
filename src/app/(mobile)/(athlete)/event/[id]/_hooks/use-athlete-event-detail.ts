"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import {
  cancelUserAttendance,
  confirmUserAttendance,
  upsertAttendance,
} from "@/actions/attendance.actions";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { useArenaTask } from "@/hooks/use-arena-task";
import { getAttendanceErrorMessage } from "../_utils/athlete-rsvp-errors";

interface UseAthleteEventDetailOptions {
  eventId: number;
  canRespond: boolean;
  userId: string;
  initialMyStatus: string | null;
  priceCents: number;
  rosterPriorityHours?: number;
  initialReservationId?: number;
  t: (key: string) => string;
  refetch: () => void;
}

export function useAthleteEventDetail({
  eventId,
  canRespond,
  userId,
  initialMyStatus,
  priceCents,
  rosterPriorityHours,
  initialReservationId,
  t,
  refetch,
}: UseAthleteEventDetailOptions) {
  const queryClient = useQueryClient();

  const [myStatus, setMyStatus] = useState<string | null>(initialMyStatus);
  const tRsvp = useTranslations("athleteRsvp");
  const [reservation, setReservation] = useState<
    { id: number; token?: string; protectedPaymentStatus?: string } | undefined
  >(initialReservationId ? { id: initialReservationId } : undefined);
  const [closedByServer, setClosedByServer] = useState(false);
  const trackTask = useArenaTask(
    "attendance",
    eventId,
    Boolean(userId) && canRespond && !closedByServer,
    true,
  );
  const [showRsvpSheet, setShowRsvpSheet] = useState(false);
  const submitting = useRef(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");

  function handleAttendanceSuccess(
    status: string,
    reservationId?: number,
    token?: string,
    protectedPaymentStatus?: string,
  ) {
    const confirmed = status === ATTENDANCE_STATUS.CONFIRMED;
    setReservation(
      confirmed && reservationId
        ? { id: reservationId, token, protectedPaymentStatus }
        : undefined,
    );
    setMyStatus(status);
    setShowRsvpSheet(
      Boolean(
        confirmed && priceCents > 0 && reservationId && !protectedPaymentStatus,
      ),
    );
    if (userId && priceCents > 0)
      void queryClient.invalidateQueries({ queryKey: ["myPayment", eventId] });
    void refetch();
  }

  async function handleConfirm(inactive: boolean) {
    if (inactive || submitting.current) return;
    setActionError("");
    if (!userId) {
      setShowRsvpSheet(true);
      return;
    }

    submitting.current = true;
    setActionLoading(true);
    trackTask("first_action");
    const res = await confirmUserAttendance(eventId).catch(() => null);
    trackTask(res?.success ? "completed" : "error");
    if (res?.success) {
      handleAttendanceSuccess(
        res.status,
        res.reservationId,
        undefined,
        res.protectedPaymentStatus,
      );
    } else {
      if (res?.error === "EVENT_ENDED") setClosedByServer(true);
      setActionError(
        getAttendanceErrorMessage(
          tRsvp,
          res?.error,
          t("errors.confirmAttendance"),
          rosterPriorityHours,
        ),
      );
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
    trackTask("first_action");
    const res = await cancelUserAttendance(eventId).catch(() => null);
    trackTask(res?.success ? "completed" : "error");
    if (res?.success) {
      setMyStatus(null);
      setReservation(undefined);
      void refetch();
    } else {
      if (res?.error === "EVENT_ENDED") setClosedByServer(true);
      setActionError(
        res?.error === "EVENT_ENDED"
          ? tRsvp("errors.eventEnded")
          : t("errors.cancelAttendance"),
      );
    }
    submitting.current = false;
    setActionLoading(false);
  }

  return {
    myStatus,
    reservation,
    closedByServer,
    setClosedByServer,
    showRsvpSheet,
    setShowRsvpSheet,
    actionLoading,
    actionError,
    handleAttendanceSuccess,
    handleConfirm,
    handleCancel,
    handleDecline,
  };
}
