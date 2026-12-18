import { describe, expect, it } from "vitest";
import { credentialScores } from "./skill-meta";

describe("credentialScores", () => {
  it("keeps unavailable values distinct from zero", () => {
    expect(credentialScores(null, null)).toEqual({
      overall: null,
      skills: null,
    });
  });
  it("displays the ten-point assessment on a hundred-point scale without modifying it", () => {
    const skills = {
      pace: 8,
      finishing: 7,
      passing: 10,
      technique: 9,
      defense: 6,
      physical: 8,
      goalkeeping: null,
    };
    expect(credentialScores(8.4, skills)).toEqual({
      overall: 84,
      skills: {
        pace: 80,
        finishing: 70,
        passing: 100,
        technique: 90,
        defense: 60,
        physical: 80,
      },
    });
    expect(skills.passing).toBe(10);
    expect(
      credentialScores(9, { ...skills, goalkeeping: 9 }).skills?.goalkeeping,
    ).toBe(90);
  });
});
