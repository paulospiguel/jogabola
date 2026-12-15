"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import {
  cancelUserAttendance,
  confirmUserAttendance,
} from "@/actions/attendance.actions";
import { ATTENDANCE_STATUS } from "@/constants/attendance";
import { useArenaTask } from "@/hooks/use-arena-task";
import type { Participant } from "@/hooks/use-event-attendance";

interface UseAthleteEventDetailOptions {
  eventId: number;
  userId: string;
  userName: string;
  initialMyStatus: string | null;
  priceCents: number;
  rosterOnly?: boolean;
  t: (key: string) => string;
  refetch: () => void;
}

type AttendanceLists = {
  confirmed: Participant[];
  reserves: Participant[];
  pending: Participant[];
};

export function useAthleteEventDetail({
  eventId,
  userId,
  userName,
  initialMyStatus,
  priceCents,
  t,
  refetch,
}: UseAthleteEventDetailOptions) {
  const trackTask = useArenaTask("attendance", eventId);
  const queryClient = useQueryClient();
  const [myStatus, setMyStatus] = useState<string | null>(initialMyStatus);
  const [guestReservationId, setGuestReservationId] = useState<number | null>(
    null,
  );
  const [showRsvpSheet, setShowRsvpSheet] = useState(false);
  const [resumePayment, setResumePayment] = useState(false);
  const submitting = useRef(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");

  function updateAttendanceCache(
    updater: (current: AttendanceLists) => AttendanceLists,
  ) {
    queryClient.setQueryData<AttendanceLists>(
      ["event", eventId, "attendance"],
      current => {
        const base =
          current ??
          ({
            confirmed: [],
            reserves: [],
            pending: [],
          } satisfies AttendanceLists);
        return updater(base);
      },
    );
  }

  function handleAttendanceSuccess(status: string, reservationId?: number) {
    if (reservationId && !userId) {
      setGuestReservationId(reservationId);
    }
    setMyStatus(status);
    setShowRsvpSheet(false);
    updateAttendanceCache(current => {
      const participant = { id: userId, name: userName, role: "Jogador" };
      const filteredConfirmed = current.confirmed.filter(p => p.id !== userId);
      const filteredReserves = current.reserves.filter(p => p.id !== userId);
      const filteredPending = current.pending.filter(p => p.id !== userId);
      if (status === ATTENDANCE_STATUS.RESERVE) {
        return {
          confirmed: filteredConfirmed,
          reserves: [participant, ...filteredReserves],
          pending: filteredPending,
        };
      }
      return {
        confirmed: [participant, ...filteredConfirmed],
        reserves: filteredReserves,
        pending: filteredPending,
      };
    });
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
    } else {
      setActionError(t("errors.confirmAttendance"));
    }
    submitting.current = false;
    setActionLoading(false);
  }

  async function handleCancel() {
    if (submitting.current) return;
    setActionError("");
    submitting.current = true;
    setActionLoading(true);
    const res = await cancelUserAttendance(eventId).catch(() => null);
    if (res?.success) {
      setMyStatus(null);
      updateAttendanceCache(current => ({
        confirmed: current.confirmed.filter(p => p.id !== userId),
        reserves: current.reserves.filter(p => p.id !== userId),
        pending: current.pending.filter(p => p.id !== userId),
      }));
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
  };
}
