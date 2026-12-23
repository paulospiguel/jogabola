"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { create } from "zustand";
import type { getMyTeams } from "@/actions/teams.actions";
import { useSession } from "@/lib/auth-client";
import type { StaffPermission } from "@/lib/staff-permissions";
import { canDo } from "@/lib/staff-ui";

type MyTeamsResult = Awaited<ReturnType<typeof getMyTeams>>;

/**
 * DTO shape returned by `getMyTeams`: each team the user can access
 * (owned ∪ staff ∪ roster), annotated with `isOwner`, `isAthlete`,
 * `staffTitle`, `permissions`, `membershipRole` and a presentation-only
 * `canManage` flag (owner or any staff; never use it to show a specific
 * action — use `activeTeamCan(permission)`). These drive which actions
 * render — they must never gate a mutation; only server-side `can()` /
 * `isTeamOwner()` checks may do that.
 */
export type TeamSummary = Extract<
  MyTeamsResult,
  { success: true }
>["data"][number];

interface TeamStore {
  activeTeamId: number | null;
  setActiveTeamIdLocal: (id: number) => void;
}

export const useTeamStore = create<TeamStore>(set => ({
  activeTeamId: null,
  setActiveTeamIdLocal: id => set({ activeTeamId: id }),
}));

export function useTeams() {
  const { data: sessionData, isPending: sessionPending } = useSession();
  const queryClient = useQueryClient();
  const { activeTeamId, setActiveTeamIdLocal } = useTeamStore();

  const {
    data: myTeams,
    error: teamsError,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["dashboard", "teams"],
    networkMode: "always",
    retry: 1,
    queryFn: async () => {
      const { getMyTeams } = await import("@/actions/teams.actions");
      const response = await getMyTeams({});
      if (!response.success) throw new Error("Could not load teams");
      return response.data;
    },
  });

  const {
    data: planData,
    isLoading: isPlanLoading,
    isError: planError,
    refetch: refetchPlan,
    isFetching: checkingPlan,
  } = useQuery({
    queryKey: ["dashboard", "planTier"],
    queryFn: async () => {
      const { getUserPlanTier } = await import("@/actions/teams.actions");
      const response = await getUserPlanTier({});
      if (!response.success) throw new Error("Could not load plan");
      return response.data;
    },
  });

  useEffect(() => {
    const defaultTeamId = (
      sessionData?.session as { teamId?: number | null } | undefined
    )?.teamId;

    if (
      sessionPending ||
      !myTeams ||
      myTeams.some(team => team.id === activeTeamId)
    )
      return;
    const fallback =
      myTeams.find(team => team.id === defaultTeamId) ?? myTeams[0];
    setActiveTeamIdLocal(fallback?.id ?? null);
  }, [
    sessionData,
    sessionPending,
    activeTeamId,
    setActiveTeamIdLocal,
    myTeams,
  ]);

  const applyTeam = (id: number) => {
    setActiveTeamIdLocal(id);
    queryClient.removeQueries({ queryKey: ["dashboard", "events"] });
    queryClient.removeQueries({ queryKey: ["dashboard", "squad"] });
    queryClient.removeQueries({ queryKey: ["squad"] });
    queryClient.removeQueries({ queryKey: ["athlete-profile"] });
    queryClient.removeQueries({ queryKey: ["payments"] });
    queryClient.removeQueries({ queryKey: ["team-payment-settings"] });
    queryClient.removeQueries({ queryKey: ["events"] });
    queryClient.removeQueries({ queryKey: ["event"] });
  };
  const setActiveTeamId = (id: number) => {
    if (id === activeTeamId) return;
    applyTeam(id);
    void import("@/actions/teams.actions").then(({ switchActiveTeam }) =>
      switchActiveTeam({ teamId: id }),
    );
  };

  // The active team's role/capability always come from the getMyTeams DTO
  // (server-trusted), never from session.user.role.
  const activeTeam =
    (myTeams ?? []).find(team => team.id === activeTeamId) ?? null;

  return {
    activeTeamId,
    setActiveTeamId,
    // createTeam already selected the team in the server transaction.
    adoptCreatedTeam: applyTeam,
    // Wait for the session switch before navigating to a server-rendered team route.
    async selectTeamForNavigation(id: number, expectedAccountId?: string) {
      const { switchActiveTeam } = await import("@/actions/teams.actions");
      const result = await switchActiveTeam({ teamId: id, expectedAccountId });
      if (result.success) applyTeam(id);
      return result.success;
    },
    myTeams: myTeams ?? [],
    activeTeam,
    /** Presentation-only per-permission gate for the active team. */
    activeTeamCan: (permission: StaffPermission) =>
      canDo(activeTeam, permission),
    isLoading,
    refetch,
    teamsError,
    planTier: planData?.planTier ?? "free",
    canCreateTeam: planData?.canCreateTeam ?? false,
    isPlanLoading,
    planError,
    refetchPlan,
    checkingPlan,
  };
}
