"use client";

import { useQuery } from "@tanstack/react-query";
import type { StaffTitle } from "@/lib/staff-permissions";
import type { PlayerSkillSnapshot } from "@/types/teams";
import { useTeams } from "./use-teams";

export interface SquadPlayer {
  id: string;
  name: string;
  email?: string | null;
  role: string;
  position?: string | null;
  status: "confirmed" | "reserve" | "pending" | "refused" | "new";
  goals: number | null;
  assists: number | null;
  rating: number | null;
  games: number | null;
  selfRating: number | null;
  highlight?: boolean;
  isRegistered?: boolean;
  canInvite?: boolean;
  isVerified?: boolean;
  nationality?: string | null;
  shirtNumber?: number | null;
  image?: string | null;
  /** Self-assessed attributes (1–10); null until the athlete rates themselves. */
  skills?: PlayerSkillSnapshot | null;
  /** Whether this athlete is also the team owner. */
  isTeamOwner?: boolean;
  /** Staff title when this athlete is also team staff. */
  staffTitle?: StaffTitle | null;
  isTeamStaff?: boolean;
  isTeamMember?: boolean;
}

export function useSquad() {
  const { activeTeamId } = useTeams();
  return useTeamSquad(activeTeamId);
}

export function useTeamSquad(
  activeTeamId: number | null,
  refreshOnOpen = false,
) {
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["squad", activeTeamId],
    networkMode: "always",
    retry: false,
    refetchOnMount: refreshOnOpen ? "always" : true,
    enabled: !!activeTeamId,
    queryFn: async (): Promise<SquadPlayer[]> => {
      if (!activeTeamId) return [];

      const { getTeamSquad } = await import("@/actions/teams.actions");
      const response = await getTeamSquad({ teamId: activeTeamId });

      if (!response.success) {
        throw new Error("Failed to fetch squad");
      }

      return response.data as SquadPlayer[];
    },
    staleTime: 1000 * 60 * 5,
  });

  return {
    players: data ?? [],
    activeTeamId,
    isLoading,
    isFetching,
    error,
    refetch,
  };
}
