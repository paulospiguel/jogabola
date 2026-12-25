"use client";

import { useQuery } from "@tanstack/react-query";
import { getPlayerHistory } from "@/actions/attendance.actions";
import {
  type AthleteProfile,
  getAthleteProfile,
} from "@/actions/teams.actions";
import { useTeams } from "@/hooks/use-teams";

export function useAthleteProfile(playerId: string | string[]) {
  const { activeTeamId } = useTeams();
  const id = Array.isArray(playerId) ? playerId[0] : playerId;

  const {
    data: profile,
    isLoading: profileLoading,
    isError: profileError,
    refetch: reloadProfile,
  } = useQuery({
    queryKey: ["athlete-profile", id, activeTeamId],
    queryFn: async (): Promise<AthleteProfile | null> => {
      if (!id || !activeTeamId) return null;
      const response = await getAthleteProfile({
        playerId: id,
        teamId: activeTeamId,
      });
      if (!response.success) {
        if (
          response.error.code === "ATHLETE_NOT_FOUND" ||
          response.error.code === "TEAM_NOT_FOUND"
        )
          return null;
        throw new Error("Profile unavailable");
      }
      return response.data as AthleteProfile;
    },
    enabled: !!id && !!activeTeamId,
  });

  // The route param may be a slug; history needs the resolved athlete id.
  const resolvedId = profile?.id;
  const {
    data: history,
    isLoading: historyLoading,
    isError: historyError,
    refetch: reloadHistory,
  } = useQuery({
    queryKey: ["athlete-history", resolvedId, activeTeamId],
    queryFn: async () => {
      if (!resolvedId || !activeTeamId) return [];
      const response = await getPlayerHistory(resolvedId, activeTeamId);
      if (!response.success) throw new Error("History unavailable");
      return response.data;
    },
    enabled: !!resolvedId && !!activeTeamId,
  });

  return {
    failed: profileError || historyError,
    retry: () => {
      if (profileError) void reloadProfile();
      if (historyError) void reloadHistory();
    },
    profile,
    history,
    isLoading: profileLoading || (!!profile && historyLoading),
  };
}
