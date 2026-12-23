"use client";
import { useQuery } from "@tanstack/react-query";
import { getRosterLimits } from "@/actions/teams.actions";
export function useRosterLimits(teamId: number, enabled = true) {
  return useQuery({
    queryKey: ["roster-limits", teamId],
    enabled,
    retry: false,
    queryFn: async () => {
      const result = await getRosterLimits({ teamId });
      if (!result.success) throw new Error(result.error.code);
      return result.data;
    },
  });
}
