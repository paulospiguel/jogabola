import { describe, expect, it } from "vitest";
import {
  DEFAULT_TEAM_CATEGORY_SLUGS,
  isDefaultTeamCategorySlug,
  normalizeCategoryName,
  toCategorySlug,
} from "@/lib/team-categories";

describe("team category helpers", () => {
  it("recognizes the three default category slugs", () => {
    expect(DEFAULT_TEAM_CATEGORY_SLUGS).toEqual([
      "recreational",
      "amateur",
      "veterans",
    ]);
    expect(isDefaultTeamCategorySlug("recreational")).toBe(true);
    expect(isDefaultTeamCategorySlug("amateur")).toBe(true);
    expect(isDefaultTeamCategorySlug("veterans")).toBe(true);
    expect(isDefaultTeamCategorySlug("sub-23")).toBe(false);
  });

  it("normalizes spacing in category names", () => {
    expect(normalizeCategoryName("  Sub-23   Masculino  ")).toBe(
      "Sub-23 Masculino",
    );
  });

  it("generates ASCII URL-safe slugs stripping diacritics", () => {
    expect(toCategorySlug("Sénior Feminino")).toBe("senior-feminino");
    expect(toCategorySlug("Futebol 7 · Formação")).toBe("futebol-7-formacao");
  });
});
