import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../../..");
const LOCALES = ["pt", "en", "es", "fr"] as const;

function readJson(locale: string) {
  return JSON.parse(
    readFileSync(resolve(root, `src/locales/${locale}.json`), "utf8"),
  ) as Record<string, unknown>;
}

function leafPaths(value: unknown, prefix = ""): string[] {
  if (typeof value === "string") return [prefix];
  if (!value || typeof value !== "object") return [`${prefix}:<invalid>`];
  return Object.entries(value).flatMap(([k, v]) =>
    leafPaths(v, prefix ? `${prefix}.${k}` : k),
  );
}

describe("ADR 0007 UI & locale contracts", () => {
  it("removes team ownership transfer from /arena/staff", () => {
    const staffPage = readFileSync(
      resolve(root, "src/app/(mobile)/(protected)/arena/staff/page.tsx"),
      "utf8",
    );
    const staffList = readFileSync(
      resolve(
        root,
        "src/app/(mobile)/(protected)/arena/staff/_components/staff-list.tsx",
      ),
      "utf8",
    );

    expect(staffPage).not.toContain("loadOwnerTransferData");
    expect(staffList).not.toContain("TransferTeamSheet");
    expect(staffList).not.toContain("TransferTeamEntry");
  });

  it("keeps teamProfile, clubLifecycle, arenaNav.team and danger blocked keys synced across locales", () => {
    const pt = readJson("pt");
    const ptTeamPaths = leafPaths(pt.teamProfile).sort();
    const ptClubPaths = leafPaths(pt.clubLifecycle).sort();
    const ptBlockedPaths = leafPaths(
      (
        (pt.profileDangerZone as Record<string, unknown>).delete as Record<
          string,
          unknown
        >
      ).blocked,
    ).sort();

    for (const locale of LOCALES) {
      const json = readJson(locale);
      expect(leafPaths(json.teamProfile).sort()).toEqual(ptTeamPaths);
      expect(leafPaths(json.clubLifecycle).sort()).toEqual(ptClubPaths);
      expect(
        leafPaths(
          (
            (json.profileDangerZone as Record<string, unknown>)
              .delete as Record<string, unknown>
          ).blocked,
        ).sort(),
      ).toEqual(ptBlockedPaths);
      expect(typeof (json.arenaNav as Record<string, unknown>).team).toBe(
        "string",
      );
    }
  });
});
