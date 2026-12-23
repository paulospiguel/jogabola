import { describe, expect, it } from "vitest";
import {
  canStartTeamDirectly,
  managementOptions,
  offeredOrientations,
  onboardingDestination,
  savedManagementIntent,
} from "../onboarding-continuation";

const free = { id: 8, name: "Quintas", isOwner: true, clubId: null };
const linked = { ...free, id: 9, name: "Seniores", clubId: 5 };
const staff = { ...free, id: 7, isOwner: false };

describe("management continuation", () => {
  it("keeps the first team prompt mounted before the active team cache updates", () => {
    expect(canStartTeamDirectly([])).toBe(true);
    expect(canStartTeamDirectly([free])).toBe(true);
    expect(canStartTeamDirectly([linked])).toBe(true);
    expect(canStartTeamDirectly([staff])).toBe(false);
    expect(canStartTeamDirectly([free, linked])).toBe(false);
    expect(canStartTeamDirectly([free, staff])).toBe(false);
  });
  it.each([
    "club",
    "team",
  ] as const)("resumes a saved %s choice without identifiers", managementIntent => {
    const survey = { role: "captain" as const, managementIntent };
    expect(onboardingDestination(survey)).toBe("/arena?start=management");
    expect(savedManagementIntent(survey, true)).toBe(managementIntent);
  });

  it("hides the club choice and ignores previous club intent when disabled", () => {
    expect(offeredOrientations(false)).toEqual(["team", "undecided"]);
    expect(offeredOrientations(true)).toEqual(["team", "club", "undecided"]);
    expect(
      onboardingDestination(
        { role: "captain", managementIntent: "club" },
        false,
      ),
    ).toBe("/arena");
    expect(
      onboardingDestination(
        { role: "captain", managementIntent: "team" },
        false,
      ),
    ).toBe("/arena?start=management");
  });

  it("preserves the fast path for a skip, an athlete and an undecided organiser", () => {
    expect(onboardingDestination()).toBe("/arena");
    expect(
      onboardingDestination({ role: "athlete", managementIntent: "club" }),
    ).toBe("/arena");
    expect(
      onboardingDestination({ role: "captain", managementIntent: "undecided" }),
    ).toBe("/arena");
    expect(onboardingDestination({ role: "captain" })).toBe("/arena");
  });

  it.each([
    undefined,
    null,
    [],
    "club",
    { role: "athlete", managementIntent: "club" },
    { role: "captain", managementIntent: "https://example.test" },
    { role: "captain", managementIntent: "undecided" },
  ])("ignores an invalid or irrelevant profile value %j", value => {
    expect(savedManagementIntent(value, true)).toBeNull();
  });

  it("respects club calendar availability", () => {
    expect(
      savedManagementIntent(
        { role: "captain", managementIntent: "club" },
        false,
      ),
    ).toBeNull();
    expect(
      savedManagementIntent(
        { role: "captain", managementIntent: "team" },
        false,
      ),
    ).toBe("team");
  });

  it("offers only free owned teams to start a club", () => {
    expect(managementOptions("club", [linked, staff, free])).toEqual([free]);
    expect(managementOptions("club", [staff, linked])).toEqual([]);
  });

  it("allows the owner to organise any of their teams independently of its club", () => {
    expect(managementOptions("team", [linked, staff, free])).toEqual([
      linked,
      free,
    ]);
  });
});
