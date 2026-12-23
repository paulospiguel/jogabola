import { z } from "zod";
import { COUNTRIES } from "@/constants/countries";

const countryCodes = new Set(COUNTRIES.map(c => c.value.toLowerCase()));

export const roleSchema = z.enum(["captain", "athlete"]);
export type UserRole = z.infer<typeof roleSchema>;
export const goals = {
  captain: [
    "organize_games",
    "payments",
    "grow_team",
    "stats",
    "communication",
    "competitions",
  ],
  athlete: ["stats", "competitions", "payments", "communication"],
} as const;
export const situations = {
  captain: ["new_team", "casual", "league", "migrated", "manual"],
  athlete: ["casual", "league", "migrated"],
} as const;
export const orientations = ["team", "club", "undecided"] as const;
export type Orientation = (typeof orientations)[number];
export const surveySchema = z
  .object({
    role: roleSchema,
    intentions: z.array(z.string()).max(3),
    context: z.string(),
    nationality: z
      .string()
      .refine(code => countryCodes.has(code))
      .optional(),
    managementIntent: z.enum(orientations).optional(),
  })
  .strict()
  .refine(({ role, intentions, context, managementIntent }) => {
    const choices: readonly string[] = goals[role];
    const contexts: readonly string[] = situations[role];
    return (
      (!managementIntent || role === "captain") &&
      new Set(intentions).size === intentions.length &&
      intentions.every(s => choices.includes(s)) &&
      (!context || contexts.includes(context))
    );
  });
export type SurveyData = z.infer<typeof surveySchema>;
export type SurveyDraft = Omit<SurveyData, "role">;
