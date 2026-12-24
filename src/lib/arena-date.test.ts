import { describe, expect, it } from "vitest";
import { arenaDateParts, formatArenaDate } from "./arena-date";

describe("Arena event dates", () => {
  const date = new Date("2026-07-26T23:15:00Z");
  const timeZone = "Europe/Lisbon";

  it("uses the same Lisbon calendar day for the date badge and full label", () => {
    expect(arenaDateParts(date, "pt", timeZone)).toEqual({
      weekday: "SEG",
      day: "27",
      label: "SEG 27 JUL",
    });
    expect(formatArenaDate(date, "pt", { timeZone })).toBe(
      "SEG 27 JUL · 00:15",
    );
    expect(
      formatArenaDate(date, "pt", { timeZone, style: "long", showTime: false }),
    ).toBe("segunda-feira, 27 de julho de 2026");
    expect(
      formatArenaDate(date, "pt", {
        timeZone,
        showTime: false,
        showYear: true,
      }),
    ).toBe("SEG 27 JUL 2026");
  });

  it.each([
    ["en", "MON 27 JUL"],
    ["es", "LUN 27 JUL"],
    ["fr", "LUN 27 JUIL"],
  ])("formats the short label in %s", (locale, label) => {
    expect(formatArenaDate(date, locale, { timeZone })).toBe(
      `${label} · 00:15`,
    );
  });
});
