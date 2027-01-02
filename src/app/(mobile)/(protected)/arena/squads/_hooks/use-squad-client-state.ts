"use client";

import { useState } from "react";
import { type SquadPlayer, useSquad } from "@/hooks/use-squad";
import { filterSquad, noFilters } from "../_utils/squad-sectors";
/**
 * A single query's state, in the minimal shape `deriveSquadQueryState`
 * needs. Mirrors the subset of TanStack Query's `UseQueryResult` this
 * screen cares about (same contract as `use-dashboard.ts`'s
 * `RawQuerySnapshot`), so the composition logic below stays
 * framework-free and unit-testable without rendering a real query.
 */
export interface RawQuerySnapshot<T> {
  data: T | undefined;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: () => void;
}

export interface SquadSectionState {
  players: SquadPlayer[];
  isInitialLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: () => void;
}

/**
 * Pure state-derivation for the Plantel roster query. Never converts an
 * error response into an empty array: `players` only falls back to `[]`
 * when the query genuinely has nothing yet (still loading, or disabled),
 * so a background refetch failure leaves the previous roster in place
 * instead of blanking the screen. Callers pass the result straight to
 * `deriveQueryViewState` to render loading/error/empty/success
 * independently of the header/search bar, which stay mounted regardless.
 */
export function deriveSquadQueryState(
  snapshot: RawQuerySnapshot<SquadPlayer[]>,
): SquadSectionState {
  return {
    players: snapshot.data ?? [],
    isInitialLoading: snapshot.isLoading,
    isFetching: snapshot.isFetching,
    error: snapshot.error,
    refetch: snapshot.refetch,
  };
}

export function useSquadClientState(manage: boolean) {
  const { players, isLoading, isFetching, error, refetch } = useSquad();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(noFilters);
  const [cards, setCards] = useState(false);
  const [panel, setPanel] = useState<"add" | "filters" | null>(null);
  const [recipient, setRecipient] = useState<string | null>(null);
  const clear = () => {
    setFilters(noFilters);
    setSearch("");
  };
  return {
    players,
    search,
    setSearch,
    filters,
    setFilters,
    cards,
    setCards,
    panel,
    setPanel,
    clear,
    setRecipient,
    emailPlayer:
      manage && recipient
        ? players.find(p => p.id === recipient && p.email)
        : null,
    manage,
    visible: filterSquad(players, search, filters, manage),
    squad: deriveSquadQueryState({
      data: players,
      isLoading,
      isFetching,
      error,
      refetch,
    }),
  };
}
