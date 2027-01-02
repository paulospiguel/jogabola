import { describe, expect, it } from "vitest";
import {
  complete,
  initialPage,
  ink,
  localDate,
  pageSchema,
  patterns,
  publicData,
  teamPagePath,
  themes,
} from "./model";

describe("Team pages", () => {
  it("keeps palettes independent across all themes", () => {
    const p = initialPage("Bio");
    p.colors.community[1] = "#111111";
    for (const theme of themes)
      expect(pageSchema.safeParse({ ...p, theme }).success).toBe(true);
    expect(p.colors.commercial[1]).not.toBe("#111111");
    expect(ink("#111111")).toBe("#ffffff");
  });
  it("accepts pages saved before the language setting and rejects unknown ones", () => {
    const p = initialPage("");
    expect(pageSchema.safeParse(p).success).toBe(true);
    expect(pageSchema.parse({ ...p, language: "fr" }).language).toBe("fr");
    expect(publicData({ ...p, language: "es" }).language).toBe("es");
    expect(pageSchema.safeParse({ ...p, language: "de" }).success).toBe(false);
  });
  it("does not include hidden fields in the public payload", () => {
    const p = initialPage("");
    p.sections = ["history"];
    p.roster = "private";
    p.goal = 40;
    p.history = "public";
    p.agenda = [{ title: "", date: "", place: "private" }];
    expect(complete(p)).toBe(true);
    expect(publicData(p)).toMatchObject({
      agenda: [],
      history: "public",
      roster: "",
      goal: 0,
    });
    expect(p.roster).toBe("private");
  });
  it("validates links, dates, shirt slots and required campaign contact", () => {
    const p = initialPage("");
    expect(
      pageSchema.safeParse({ ...p, instagram: "javascript:test" }).success,
    ).toBe(false);
    expect(
      pageSchema.safeParse({
        ...p,
        agenda: [{ title: "x", date: "2026-02-29T10:00", place: "" }],
      }).success,
    ).toBe(false);
    const s = {
      name: "A",
      role: "",
      position: "left",
      logo: "",
      offer: "",
      url: "",
    };
    expect(pageSchema.safeParse({ ...p, partners: [s, s] }).success).toBe(
      false,
    );
    expect(complete({ ...p, support: true, campaign: "A" })).toBe(false);
  });
  it("uses Lisbon local time and the explicit public path", () => {
    expect(localDate(new Date("2026-07-14T20:00Z"))).toBe("2026-07-14T21:00");
    expect(teamPagePath("quintas-fc")).toBe("/teams/quintas-fc");
  });
});
it("preserves legacy shirts and validates composable kit settings", () => {
  const page = initialPage("");
  expect(pageSchema.parse(page).kit).toBeUndefined();
  const kit = {
    sleeves: "longSleeves",
    collar: "polo",
    cuffs: false,
    sidePanels: true,
    contrastSleeves: true,
    shoulderStripes: true,
  };
  for (const pattern of patterns) {
    const saved = pageSchema.parse({ ...page, kit, pattern });
    expect(publicData(saved)).toMatchObject({ kit, pattern });
  }
  expect(
    pageSchema.safeParse({ ...page, kit: { ...kit, collar: "invalid" } })
      .success,
  ).toBe(false);
});
