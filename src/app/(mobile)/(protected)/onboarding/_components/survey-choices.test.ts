import { expect, it } from "vitest";
import { toggleSurveyChoice } from "./survey-choices";

it("keeps the existing draft at the limit and allows a different choice after going back", () => {
  const draft = ["payments", "stats", "communication"];
  expect(toggleSurveyChoice(draft, "competitions")).toEqual(draft);
  const updated = toggleSurveyChoice(
    toggleSurveyChoice(draft, "stats"),
    "competitions",
  );
  expect(updated).toEqual(["payments", "communication", "competitions"]);
  expect(draft).toEqual(["payments", "stats", "communication"]);
});

it("allows an empty optional survey", () => {
  expect(toggleSurveyChoice(["stats"], "stats")).toEqual([]);
});
