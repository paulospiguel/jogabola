import { describe, expect, it } from "vitest";
import {
  athleteProfileHref,
  athleteSlug,
  matchesAthleteParam,
} from "./athlete-slug";

describe("athleteSlug", () => {
  it("derives a readable slug from the name", () => {
    expect(athleteSlug("André Pinto", "demo-squad-8")).toMatch(
      /^andre-pinto-[0-9a-z]{7}$/,
    );
  });

  it("gives different slugs to athletes with the same name", () => {
    expect(athleteSlug("André Pinto", "user-a")).not.toBe(
      athleteSlug("André Pinto", "user-b"),
    );
  });

  it("is stable and falls back when the name is empty", () => {
    expect(athleteSlug("André Pinto", "x")).toBe(
      athleteSlug("André Pinto", "x"),
    );
    expect(athleteSlug("  ", "x")).toMatch(/^atleta-/);
  });
});

describe("matchesAthleteParam", () => {
  it("accepts the slug, the raw id and a renamed slug", () => {
    const slug = athleteSlug("André Pinto", "demo-squad-8");
    expect(matchesAthleteParam(slug, "demo-squad-8")).toBe(true);
    expect(matchesAthleteParam("demo-squad-8", "demo-squad-8")).toBe(true);
    const key = slug.split("-").pop() as string;
    expect(matchesAthleteParam(`andre-p-silva-${key}`, "demo-squad-8")).toBe(
      true,
    );
  });

  it("rejects other athletes", () => {
    expect(matchesAthleteParam(athleteSlug("André Pinto", "a"), "b")).toBe(
      false,
    );
  });
});

describe("athleteProfileHref", () => {
  it("builds the profile path with an optional hash", () => {
    expect(
      athleteProfileHref({ id: "x", name: "Rui Tavares" }, "#history"),
    ).toMatch(/^\/arena\/squads\/player\/rui-tavares-[0-9a-z]{7}#history$/);
  });
});
