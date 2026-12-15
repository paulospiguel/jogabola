import {
  type TournamentSharedResult,
  tournamentOgDescription,
  tournamentOgTitle,
} from "./tournament-share";

export interface TournamentMetadataFields {
  title: string;
  description?: string;
}

export function resolveTopScorers(
  scorers: TournamentSharedResult["top"],
): TournamentSharedResult["top"] {
  const valid = scorers
    .map(([name, goals]): [string, number] => [name.trim(), goals])
    .filter(
      ([name, goals]) => name.length > 0 && Number.isFinite(goals) && goals > 0,
    );

  if (valid.length === 0) {
    return [];
  }

  const maxGoals = Math.max(...valid.map(([, goals]) => goals));
  return valid
    .filter(([, goals]) => goals === maxGoals)
    .sort(([leftName], [rightName]) => leftName.localeCompare(rightName));
}

export function formatTournamentPoints(
  points: number,
  formatPoints: (count: number) => string,
): string {
  // ICU plural rules treat 0 as "one" in pt/fr ("0 pt"); derive the plural form for 0.
  if (points === 0) {
    return formatPoints(2).replace("2", "0");
  }
  return formatPoints(points);
}

export function buildTournamentMetadata(
  result: TournamentSharedResult | null,
): TournamentMetadataFields {
  if (!result) {
    return { title: "Resultado do torneio · JogaBola" };
  }

  const normalized: TournamentSharedResult = {
    ...result,
    top: resolveTopScorers(result.top),
  };

  return {
    title: tournamentOgTitle(normalized),
    description: tournamentOgDescription(normalized),
  };
}

export function buildTopScorerKeys(
  scorers: TournamentSharedResult["top"],
): string[] {
  const occurrences = new Map<string, number>();

  return scorers.map(([name, goals]) => {
    const identity = `${name}:${goals}`;
    const occurrence = (occurrences.get(identity) ?? 0) + 1;
    occurrences.set(identity, occurrence);
    return `${identity}:${occurrence}`;
  });
}
