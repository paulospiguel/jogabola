import { describe, expect, it } from "vitest";
import { teamSlug } from "./team-slug";

describe("teamSlug", () => {
  it.each([
    ["Os Galáticos", "os-galaticos"],
    ["União São João & Cª", "uniao-sao-joao-c"],
    ["  Leões  da Tapada! ", "leoes-da-tapada"],
    ["", ""],
  ])("turns %j into %j", (name, slug) => {
    expect(teamSlug(name)).toBe(slug);
  });
});
