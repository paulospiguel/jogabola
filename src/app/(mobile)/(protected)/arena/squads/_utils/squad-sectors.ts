import type { SquadPlayer } from "@/hooks/use-squad";

export type TacticalSectorKey = "GK" | "DEF" | "MID" | "FWD" | "OTHER";

export interface SquadSectorGroup {
  key: TacticalSectorKey;
  players: SquadPlayer[];
}

const SECTOR_ORDER: readonly TacticalSectorKey[] = [
  "GK",
  "DEF",
  "MID",
  "FWD",
  "OTHER",
] as const;

export function normalizePlayerSector(
  position?: string | null,
): TacticalSectorKey {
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
    players: buckets[key],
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
