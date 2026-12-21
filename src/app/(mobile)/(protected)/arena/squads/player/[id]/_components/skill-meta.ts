import type { JbIconName } from "@/components/icons/jb/jb-icon";
import type { OutfieldSkill } from "@/lib/self-assessment";

/** Radar order mirrors how a play develops: run, finish, pass, carry, stop, hold. */
export const RADAR_SKILLS: readonly OutfieldSkill[] = [
  "pace",
  "finishing",
  "passing",
  "technique",
  "defense",
  "physical",
] as const;

export const SKILL_ICON: Record<OutfieldSkill | "goalkeeping", JbIconName> = {
  pace: "pace",
  finishing: "shot",
  passing: "pass",
  technique: "dribble",
  defense: "defend",
  physical: "physical",
  goalkeeping: "glove",
};

export const POSITION_ICON: Record<string, JbIconName> = {
  GK: "glove",
  DEF: "defend",
  MID: "pass",
  FWD: "shot",
};

/** Colour never carries meaning alone: every band also shows its number. */
export function skillTone(value: number): string {
  if (value <= 3) return "#F59E0B";
  if (value <= 6) return "#38BDF8";
  return "#7CFF4F";
}

// Credentials use a 100-point scale. Keep the underlying assessment unchanged.
export function credentialScores(
  overall: number | null,
  skills: import("@/types/teams").PlayerSkillSnapshot | null,
) {
  const toPoints = (value: number) => Math.round(value * 10);
  return {
    overall: overall == null ? null : toPoints(overall),
    skills: skills && {
      pace: toPoints(skills.pace),
      finishing: toPoints(skills.finishing),
      passing: toPoints(skills.passing),
      technique: toPoints(skills.technique),
      defense: toPoints(skills.defense),
      physical: toPoints(skills.physical),
      ...(skills.goalkeeping != null
        ? { goalkeeping: toPoints(skills.goalkeeping) }
        : {}),
    },
  };
}
