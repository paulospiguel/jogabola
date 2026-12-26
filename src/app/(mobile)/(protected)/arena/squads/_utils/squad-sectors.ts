import type { SquadPlayer } from "@/hooks/use-squad";

export type TacticalSectorKey = "GK" | "DEF" | "MID" | "FWD" | "OTHER";

export interface SquadSectorGroup {
  key: TacticalSectorKey;
  players: SquadPlayer[];
}

export const SECTOR_ORDER: readonly TacticalSectorKey[] = [
  "GK",
  "DEF",
  "MID",
  "FWD",
  "OTHER",
] as const;

export function normalizePlayerSector(
  position?: string | null,
): TacticalSectorKey {
  position = position?.trim().toUpperCase();
  if (position === "CB") return "DEF";
  if (position === "FW") return "FWD";
  if (
    position === "GK" ||
    position === "DEF" ||
    position === "MID" ||
    position === "FWD"
  ) {
    return position;
  }
  return "OTHER";
}

/**
 * Groups squad players in tactical pitch order (GK → DEF → MID → FWD → OTHER),
 * omitting empty sectors so the UI only displays active groups.
 */
export function groupPlayersBySector(
  players: SquadPlayer[],
): SquadSectorGroup[] {
  const buckets: Record<TacticalSectorKey, SquadPlayer[]> = {
    GK: [],
    DEF: [],
    MID: [],
    FWD: [],
    OTHER: [],
  };

  for (const player of players) {
    buckets[normalizePlayerSector(player.position)].push(player);
  }

  return SECTOR_ORDER.filter(key => buckets[key].length > 0).map(key => ({
    key,
    players: buckets[key].sort(
      (a, b) =>
        (a.shirtNumber ?? 100) - (b.shirtNumber ?? 100) ||
        a.name.localeCompare(b.name),
    ),
  }));
}

export interface SquadVerificationSummary {
  total: number;
  verified: number;
  pending: number;
}

export function summarizeSquadVerification(
  players: SquadPlayer[],
): SquadVerificationSummary {
  let verified = 0;
  for (const player of players) {
    if (player.isVerified) verified += 1;
  }
  const total = players.length;
  return {
    total,
    verified,
    pending: total - verified,
  };
}

export type SquadFilters = {
  position: TacticalSectorKey | "all";
  verification: "all" | "verified" | "pending";
};
export const noFilters: SquadFilters = { position: "all", verification: "all" };
const searchable = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
export function filterSquad(
  players: SquadPlayer[],
  search: string,
  filters: SquadFilters,
  contacts: boolean,
) {
  const query = searchable(search);
  return players.filter(p => {
    if (
      filters.position !== "all" &&
      normalizePlayerSector(p.position) !== filters.position
    )
      return false;
    if (
      filters.verification !== "all" &&
      Boolean(p.isVerified) !== (filters.verification === "verified")
    )
      return false;
    return (
      !query ||
      [p.name, p.shirtNumber, p.position, contacts ? p.email : null].some(
        value => value != null && searchable(String(value)).includes(query),
      )
    );
  });
}
