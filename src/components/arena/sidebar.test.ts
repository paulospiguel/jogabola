import { describe, expect, it } from "vitest";
import { getSidebarGroups, isSidebarItemActive } from "./sidebar-items";

describe("getSidebarGroups", () => {
  it("organizes core operations, management, and tools in order", () => {
    const groups = getSidebarGroups({
      showStaff: true,
      clubCalendarEnabled: true,
    });

    expect(groups.map(group => group.id)).toEqual([
      "operations",
      "management",
      "tools",
    ]);
    expect(groups[0].items.map(item => item.href)).toEqual([
      "/arena",
      "/arena/events",
      "/arena/squads",
      "/arena/payments",
    ]);
    expect(groups[1].items.map(item => item.href)).toEqual([
      "/arena/team",
      "/arena/club",
      "/arena/staff",
    ]);
    expect(groups[2].items.map(item => item.href)).toEqual([
      "/arena/simulator",
    ]);
  });

  it("excludes top-bar utilities (notifications and timer)", () => {
    const hrefs = getSidebarGroups({
      showStaff: true,
      clubCalendarEnabled: true,
    }).flatMap(group => group.items.map(item => item.href));

    expect(hrefs).not.toContain("/arena/notifications");
    expect(hrefs).not.toContain("/timer");
  });

  it("omits staff when user is not owner or staff", () => {
    const groups = getSidebarGroups({
      showStaff: false,
      clubCalendarEnabled: true,
    });

    const management = groups.find(group => group.id === "management");
    expect(management?.items.map(item => item.href)).toEqual([
      "/arena/team",
      "/arena/club",
    ]);
  });

  it("keeps team management when both club calendar and staff are hidden", () => {
    const groups = getSidebarGroups({
      showStaff: false,
      clubCalendarEnabled: false,
    });

    expect(groups.map(group => group.id)).toEqual([
      "operations",
      "management",
      "tools",
    ]);
    expect(groups[1].items.map(item => item.href)).toEqual(["/arena/team"]);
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
