"use client";
import {
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useState,
} from "react";

type LockedTeam = { id: number; name?: string };
const Team = createContext<LockedTeam | null>(null);
const SetTeam = createContext<((team: LockedTeam | null) => void) | null>(null);
export function useLockedTeam() {
  const team = useContext(Team);
  return { lockedTeamId: team?.id ?? null, lockedTeamName: team?.name };
}
// The shell owns the displayed team. An event must not change the account's active team.
export function ArenaTeamScope({ children }: { children: ReactNode }) {
  const [team, setTeam] = useState<LockedTeam | null>(null);
  return (
    <SetTeam.Provider value={setTeam}>
      <Team.Provider value={team}>{children}</Team.Provider>
    </SetTeam.Provider>
  );
}
export function LockedTeamProvider({
  teamId,
  teamName,
  children,
}: {
  teamId: number;
  teamName?: string;
  children: ReactNode;
}) {
  const lock = useContext(SetTeam);
  useLayoutEffect(() => {
    lock?.({ id: teamId, name: teamName });
    return () => lock?.(null);
  }, [lock, teamId, teamName]);
  return (
    <Team.Provider value={{ id: teamId, name: teamName }}>
      {children}
    </Team.Provider>
  );
}
