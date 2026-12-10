export type TeamRole = "owner" | "staff" | "player";

/** Self-assessed skill snapshot (1–10) used by squad/athlete views. */
export interface PlayerSkillSnapshot {
  finishing: number;
  defense: number;
  passing: number;
  pace: number;
  physical: number;
  technique: number;
  goalkeeping: number | null;
}
