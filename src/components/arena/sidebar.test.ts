import { describe, expect, it } from "vitest";
import { getSidebarGroups, isSidebarItemActive } from "./sidebar-items";

describe("getSidebarGroups", () => {
  it("orders primary and secondary sidebar groups as configured", () => {
    const groups = getSidebarGroups({
      showStaff: true,
      clubCalendarEnabled: true,
    });

    expect(groups.map(group => group.id)).toEqual(["primary", "secondary"]);
    expect(groups[0].items.map(item => item.href)).toEqual([
      "/arena/club",
      "/arena",
      "/arena/squads",
      "/arena/staff",
      "/arena/payments",
    ]);
    expect(groups[1].items.map(item => item.href)).toEqual([
      "/arena/settings",
      "/arena/simulator",
      "/timer",
    ]);
    expect(groups[1].items.map(item => Boolean(item.disabled))).toEqual([
      false,
      true,
      true,
    ]);
  });

  it("opens a club without requiring access to an active team", () => {
    const [primary] = getSidebarGroups({
      showStaff: false,
      clubCalendarEnabled: true,
    });
    expect(
      primary.items.find(item => item.href === "/arena/club")?.requiresTeam,
    ).toBe(false);
    expect(
      primary.items.find(item => item.href === "/arena/squads")?.requiresTeam,
    ).toBe(true);
  });

  it("omits staff when user is not owner or staff", () => {
    const groups = getSidebarGroups({
      showStaff: false,
      clubCalendarEnabled: true,
    });

    expect(groups[0].items.map(item => item.href)).toEqual([
      "/arena/club",
      "/arena",
      "/arena/squads",
      "/arena/payments",
    ]);
  });

  it("omits club when club calendar feature is disabled", () => {
    const groups = getSidebarGroups({
      showStaff: false,
      clubCalendarEnabled: false,
    });

    expect(groups[0].items.map(item => item.href)).toEqual([
      "/arena",
      "/arena/squads",
      "/arena/payments",
    ]);
  });
});

describe("isSidebarItemActive", () => {
  it("matches dashboard only on the exact /arena path", () => {
    expect(isSidebarItemActive("/arena", "/arena")).toBe(true);
    expect(isSidebarItemActive("/arena", "/arena/club")).toBe(false);
  });

  it("matches subroutes for non-dashboard destinations", () => {
    expect(isSidebarItemActive("/arena/club", "/arena/club")).toBe(true);
    expect(isSidebarItemActive("/arena/club", "/arena/club/12")).toBe(true);
  });
});
