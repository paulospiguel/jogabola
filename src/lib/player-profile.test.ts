import { describe, expect, it } from "vitest";
import {
  getPublishBlocker,
  isValidHandle,
  normalizeInstagram,
  suggestHandle,
} from "./player-profile";

const yearsAgo = (years: number) => `${new Date().getFullYear() - years}-01-01`;

describe("player profile rules", () => {
  it("only lets adults with a birth date publish", () => {
    expect(getPublishBlocker(null)).toBe("BIRTH_DATE_REQUIRED");
    expect(getPublishBlocker(yearsAgo(15))).toBe("UNDERAGE");
    expect(getPublishBlocker(yearsAgo(30))).toBeNull();
  });

  it("normalizes Instagram input and rejects other links", () => {
    expect(normalizeInstagram("@Joga.Bola")).toBe("joga.bola");
    expect(
      normalizeInstagram("https://www.instagram.com/joga_bola/?hl=pt"),
    ).toBe("joga_bola");
    expect(normalizeInstagram("  ")).toBe("");
    expect(normalizeInstagram("https://evil.example/x")).toBeNull();
    expect(normalizeInstagram("javascript:alert(1)")).toBeNull();
  });

  it("suggests handles that are always valid", () => {
    for (const name of ["João Conceição", "", "!!!", "A".repeat(80)]) {
      expect(isValidHandle(suggestHandle(name, "user_AbC123"))).toBe(true);
    }
    expect(suggestHandle("João Conceição", "user_AbC123")).toBe(
      "joao-conceicao-c123",
    );
  });
});
