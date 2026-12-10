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
