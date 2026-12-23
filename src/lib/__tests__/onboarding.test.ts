import { describe, expect, it } from "vitest";
import {
  goals,
  orientations,
  roleSchema,
  situations,
  surveySchema,
} from "../onboarding";

describe("onboarding survey", () => {
  const base = { role: "captain", intentions: [], context: "" };
  it("keeps all questions optional after the account role", () => {
    for (const role of roleSchema.options)
      expect(surveySchema.safeParse({ ...base, role }).success).toBe(true);
  });
  it("accepts each role's actual goals and contexts", () => {
    for (const role of roleSchema.options)
      for (const goal of goals[role])
        for (const context of situations[role]) {
          expect(
            surveySchema.safeParse({
              role,
              context,
              intentions: [goal],
              nationality: "pt",
            }).success,
          ).toBe(true);
        }
  });
  it.each(
    orientations,
  )("records %s only as a captain's preference", managementIntent => {
    expect(surveySchema.safeParse({ ...base, managementIntent }).success).toBe(
      true,
    );
    expect(
      surveySchema.safeParse({ ...base, role: "athlete", managementIntent })
        .success,
    ).toBe(false);
  });
  it.each([
    { role: "club" },
    { clubId: 18 },
    { managementIntent: "owner" },
    { context: "other" },
    { role: "athlete", context: "new_team" },
    { role: "athlete", intentions: ["grow_team"] },
    { intentions: ["stats", "stats"] },
    { intentions: goals.captain.slice(0, 4) },
    { nationality: "xx" },
  ])("rejects invalid input %j", value => {
    expect(surveySchema.safeParse({ ...base, ...value }).success).toBe(false);
  });
});
