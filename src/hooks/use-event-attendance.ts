"use client";

import { useQuery } from "@tanstack/react-query";

import {
  getEventAttendanceWithUsers,
  getPublicEventAvailability,
} from "@/actions/attendance.actions";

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
}

export function useEventAttendance(eventId: number) {
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["event", eventId, "attendance"],
    queryFn: async () => {
      if (!eventId) {
        return {
          confirmed: [],
          reserves: [],
          pending: [],
          confirmedCount: 0,
          reserveCount: 0,
          pendingCount: 0,
          isRosterHidden: false,
        };
      }
      const response = await getEventAttendanceWithUsers(eventId);
      if (response.success) {
        return {
          ...response.data,
          confirmedCount: response.data.confirmed.length,
          reserveCount: response.data.reserves.length,
          pendingCount: response.data.pending.length,
          isRosterHidden: false,
        };
      }
      if (response.error === "UNAUTHORIZED" || response.error === "FORBIDDEN") {
        const availability = await getPublicEventAvailability(eventId);
        if (availability.success) {
          return {
            confirmed: [],
            reserves: [],
            pending: [],
            confirmedCount: availability.data.confirmedCount,
            reserveCount: availability.data.reserveCount,
            pendingCount: availability.data.pendingCount,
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
        isRosterHidden: true,
      };
    },
    enabled: eventId > 0,
    staleTime: 1000 * 60 * 5,
  });

  return {
    confirmed: data?.confirmed ?? [],
    reserves: data?.reserves ?? [],
    pending: data?.pending ?? [],
    confirmedCount: data?.confirmedCount ?? data?.confirmed.length ?? 0,
    reserveCount: data?.reserveCount ?? data?.reserves.length ?? 0,
    pendingCount: data?.pendingCount ?? data?.pending.length ?? 0,
    isRosterHidden: data?.isRosterHidden ?? false,
    isLoading,
    isFetching,
    error,
    refetch,
  };
}
