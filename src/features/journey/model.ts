import type { Position } from "@/lib/self-assessment";
import type { StaffTitle } from "@/lib/staff-permissions";

export interface JourneyTeam {
  id: number;
  name: string;
  owner: boolean;
  athlete: boolean;
  staff: StaffTitle | null;
}

export interface JourneyClub {
  id: number;
  name: string;
  owner: boolean;
  role: "admin" | "member";
}

interface Spell {
  teamName: string;
  startYear: number;
  endYear: number | null;
}

interface Confirmations {
  year: number;
  total: number;
  games: number;
  training: number;
  challenges: number;
}

export interface JourneyYear {
  year: number;
  record?: Confirmations;
  career: Spell[];
}

// Null means the read failed. Only a successful empty result means no records.
export interface JourneyData {
  teams: JourneyTeam[] | null;
  clubs: JourneyClub[] | null;
  assessments: { primaryPosition: Position; overall: number }[] | null;
  confirmations: Confirmations[] | null;
  career: Spell[] | null;
}

export type Perspective = "all" | "athlete" | "organiser" | "staff" | "clubs";

export function teamsFor(
  teams: JourneyData["teams"],
  perspective: Perspective,
) {
  return (teams ?? []).filter(team => {
    switch (perspective) {
      case "all":
        return true;
      case "athlete":
        return team.athlete;
      case "organiser":
        return team.owner;
      case "staff":
        return team.staff !== null;
      default:
        return false;
    }
  });
}

export function availablePerspectives(data: JourneyData) {
  const options: Perspective[] = ["all"];
  if (
    data.assessments?.length ||
    data.confirmations?.length ||
    data.career?.length ||
    data.teams?.some(team => team.athlete)
  )
    options.push("athlete");
  if (data.teams?.some(team => team.owner)) options.push("organiser");
  if (data.teams?.some(team => team.staff)) options.push("staff");
  if (data.clubs?.length) options.push("clubs");
  return options;
}

export function buildTimeline(
  confirmations: JourneyData["confirmations"],
  career: JourneyData["career"],
) {
  const years = new Map<number, JourneyYear>();
  for (const record of confirmations ?? [])
    years.set(record.year, { year: record.year, record, career: [] });
  for (const spell of career ?? []) {
    const year = spell.startYear;
    const entry: JourneyYear = years.get(year) ?? { year, career: [] };
    if (
      !entry.career.some(
        other =>
          other.teamName === spell.teamName && other.endYear === spell.endYear,
      )
    )
      entry.career.push(spell);
    years.set(year, entry);
  }
  return [...years.values()].sort((a, b) => b.year - a.year);
}

export function shouldOfferFirstTeam(data: JourneyData) {
  return data.teams?.length === 0 && data.clubs?.length === 0;
}
