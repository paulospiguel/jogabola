"use client";

import { createContext, useContext, useState } from "react";
import type { ClubSummary } from "../_hooks/use-club-calendar";

import type { FixtureScope } from "../_utils/club-calendar-view";

interface CalendarView {
  scope: FixtureScope;
  teamId: number | null;
  seasonId: number | null;
}
export interface ClubContextValue {
  view: CalendarView;
  changeView: (change: Partial<CalendarView>) => void;
  accountId: string;
  club: ClubSummary;
  /** Presentation only: the server re-checks admin rights on every write. */
  isAdmin: boolean;
  /** Presentation only: the server re-checks who may write fixtures. */
  canCreateFixtures: boolean;
}

const ClubContext = createContext<ClubContextValue | null>(null);

export function ClubProvider({
  club,
  accountId,
  children,
}: {
  club: ClubSummary;
  accountId: string;
  children: React.ReactNode;
}) {
  const [view, setView] = useState<CalendarView>({
    scope: "upcoming",
    seasonId: null,
    teamId: null,
  });
  return (
    <ClubContext.Provider
      value={{
        club,
        accountId,
        view,
        changeView: change => setView(previous => ({ ...previous, ...change })),
        isAdmin: club.role === "admin",
        canCreateFixtures:
          club.fixtureTeams.length > 0 && club.archivedAt === null,
      }}
    >
      {children}
    </ClubContext.Provider>
  );
}

export function useClub() {
  const value = useContext(ClubContext);
  if (!value) throw new Error("useClub must be used inside <ClubProvider>");
  return value;
}
