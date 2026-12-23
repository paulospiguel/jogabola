"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { CreateTeamSheet } from "./create-team-sheet";
import { NoTeamModal } from "./no-team-modal";

type AfterCreation = (team: { id: number; name: string }) => void;
interface TeamGateContextValue {
  openTeamCreation: () => void;
  onTeamCreated: (handler: AfterCreation) => () => void;
  hasTeam: boolean;
  role: string | null;
  requireTeam: () => boolean; // returns true if has team (proceed), false + opens modal if not
}

const TeamGateContext = createContext<TeamGateContextValue>({
  hasTeam: true,
  role: null,
  requireTeam: () => true,
  openTeamCreation: () => {},
  onTeamCreated: () => () => {},
});

export function useTeamGate() {
  return useContext(TeamGateContext);
}

interface TeamGateProviderProps {
  accountId: string;
  hasTeam: boolean;
  role: string | null;
  children: React.ReactNode;
}

export function TeamGateProvider({
  accountId,
  hasTeam,
  role,
  children,
}: TeamGateProviderProps) {
  const [dialog, setDialog] = useState<"missing" | "create" | null>(null);
  const continuation = useRef<AfterCreation | null>(null);
  // Only the mounted onboarding page can opt in to a follow-up.
  const onTeamCreated = useCallback((handler: AfterCreation) => {
    continuation.current = handler;
    return () => {
      if (continuation.current === handler) continuation.current = null;
    };
  }, []);
  const openTeamCreation = () => setDialog("create");
  const close = () => setDialog(null);

  function requireTeam() {
    if (hasTeam) return true;
    setDialog("missing");
    return false;
  }

  return (
    <TeamGateContext.Provider
      value={{ hasTeam, role, requireTeam, openTeamCreation, onTeamCreated }}
    >
      {children}
      <NoTeamModal
        open={dialog === "missing"}
        onClose={close}
        onCreate={openTeamCreation}
      />
      {dialog === "create" && (
        <CreateTeamSheet
          expectedAccountId={accountId}
          onClose={close}
          onCreated={team => {
            close();
            continuation.current?.(team);
          }}
        />
      )}
    </TeamGateContext.Provider>
  );
}
