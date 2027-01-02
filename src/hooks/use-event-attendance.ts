"use client";

import { useQuery } from "@tanstack/react-query";

import {
  getEventAttendanceWithUsers,
  getMyEventWaitlistPosition,
  getPublicEventAvailability,
} from "@/actions/attendance.actions";
import { filterUnanswered } from "@/lib/arena-personal-response";

export interface Participant {
  id: string | number;
  name: string;
  role: string;
  status?: string;
  shirtNumber?: number | null;
  position?: string | null;
  image?: string | null;
  verified?: boolean;
  isTeamOwner?: boolean;
  isTeamStaff?: boolean;
  isTeamMember?: boolean;
  paymentStatus?: string | null;
  paymentMethod?: string | null;
  paymentAmountCents?: number | null;
  waitlistPosition?: number | null;
  responseRecorder?: string | null;
}

/** The viewer's own place in the queue, while they are waiting. */
export function useWaitlistPosition(
  eventId: number,
  viewerId: string,
  waiting: boolean,
) {
  const { data } = useQuery({
    // Shares the event prefix, so refreshing the event refreshes the position.
    queryKey: ["event", eventId, "my-waitlist-position", viewerId],
    queryFn: () => getMyEventWaitlistPosition(eventId),
    enabled: waiting,
    staleTime: 0,
  });
  return waiting ? (data ?? null) : null;
}

export function useEventAttendance(
  eventId: number,
  viewerId: string,
  shareToken?: string,
) {
  const { data, isLoading, isFetching, isFetchedAfterMount, error, refetch } =
    useQuery({
      queryKey: ["event", eventId, "attendance", viewerId],
      queryFn: async () => {
        if (!eventId) {
          return {
            confirmed: [],
            reserves: [],
            pending: [],
            confirmedCount: 0,
            reserveCount: 0,
            pendingCount: 0,
            management: null,
            isRosterHidden: false,
          };
        }
        const response = await getEventAttendanceWithUsers(eventId);
        if (response.success) {
          return {
            ...response.data,
            confirmedCount: response.data.confirmed.length,
            reserveCount: response.data.reserves.length,
            pendingCount: filterUnanswered(response.data.pending).length,
            isRosterHidden: false,
          };
        }
        if (
          response.error === "UNAUTHORIZED" ||
          response.error === "FORBIDDEN"
        ) {
          const availability = await getPublicEventAvailability(
            shareToken ?? eventId,
          );
          if (availability.success) {
            return {
              confirmed: [],
              reserves: [],
              pending: [],
              confirmedCount: availability.data.confirmedCount,
              reserveCount: availability.data.reserveCount,
              pendingCount: availability.data.pendingCount,
              management: null,
              isRosterHidden: true,
            };
          }
        }
        return {
          confirmed: [],
          reserves: [],
          pending: [],
          confirmedCount: 0,
          reserveCount: 0,
          pendingCount: 0,
          management: null,
          isRosterHidden: true,
        };
      },
      enabled: eventId > 0,
      staleTime: 0,
      retry: false,
      networkMode: "always",
      refetchOnMount: "always",
    });

  return {
    confirmed: data?.confirmed ?? [],
    reserves: data?.reserves ?? [],
    pending: data?.pending ?? [],
    confirmedCount: data?.confirmedCount ?? data?.confirmed.length ?? 0,
    reserveCount: data?.reserveCount ?? data?.reserves.length ?? 0,
    pendingCount: data?.pendingCount ?? 0,
    management: isFetchedAfterMount && !error ? data?.management : null,
    isRosterHidden: data?.isRosterHidden ?? false,
    isLoading: isLoading || (isFetching && !isFetchedAfterMount),
    isFetching,
    error,
    refetch,
  };
}
