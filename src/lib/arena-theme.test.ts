import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import {
  ARENA_THEME_KEY,
  appearancePolicy,
  arenaThemeMode,
  isPilotRoute,
  themeBootstrap,
} from "./arena-theme";

describe("Arena appearance", () => {
  it.each([
    "/arena",
    "/arena/profile",
    "/arena/events",
    "/arena/events/1",
    "/event/test",
    "/onboarding",
    "/arena/payments",
    "/arena/payments/2",
  ])("enables the pilot on %s", path => {
    expect(isPilotRoute(path)).toBe(true);
  });

  it.each([
    "/",
    "/players/name",
    "/timer",
    "/arena/profile/public",
    "/event/1/payment/result/2",
    "/arena/club",
    "/arena/events/1/edit",
  ])("keeps %s outside pilot workflows", path => {
    expect(isPilotRoute(path)).toBe(false);
  });

  it.each([
    "/",
    "/auth",
    "/pricing",
    "/ai",
    "/ai-secretary",
    "/timer/tournament",
    "/players/player",
    "/privacy",
  ])("keeps %s light regardless of Arena preference", path => {
    for (const mode of ["standard", "off", "pilot", "prepare"] as const) {
      expect(appearancePolicy(path, mode).forcedTheme).toBe("light");
    }
  });

  it.each([
    "/arena/club/1",
    "/arena/squads",
    "/arena/profile",
    "/event/1/payment/result/2",
    "/transfer/token",
    "/club-transfer/token",
    "/onboarding",
  ])("shares appearance on %s without enabling pilot features", path => {
    expect(appearancePolicy(path, arenaThemeMode())).toMatchObject({
      customizable: true,
      enabled: false,
      defaultTheme: "light",
      forcedTheme: undefined,
    });
    expect(appearancePolicy(path, "off").forcedTheme).toBe("dark");
  });

  it.each([
    [null, "light"],
    ["system", "dark"],
    ["dark", "dark"],
    ["light", "light"],
  ])("resolves %s before the first standard paint", (choice, expected) => {
    const documentElement = {
      dataset: {},
      style: {},
      classList: { toggle: () => {} },
    };
    runInNewContext(themeBootstrap("standard", true), {
      document: { documentElement },
      localStorage: { getItem: () => choice },
      matchMedia: () => ({ matches: true }),
    });
    expect(documentElement.dataset).toEqual({ arenaTheme: expected });
  });

  it("fails closed and leaves the preference intact on rollback", () => {
    expect(arenaThemeMode("unknown")).toBe("off");
    expect(themeBootstrap("off", false)).toBe("");
    expect(themeBootstrap("pilot", false)).toBe("");
  });

  it.each([
    "light",
    "dark",
    "system",
  ] as const)("rolls back without replacing %s", choice => {
    const storage = new Map([[ARENA_THEME_KEY, choice]]);
    const element = {
      dataset: { arenaTheme: "" },
      style: { colorScheme: "" },
      classList: { toggle: () => {} },
    };
    for (const mode of [
      "pilot",
      "off",
      "prepare",
      "pilot",
      "standard",
    ] as const) {
      const policy = appearancePolicy("/arena/payments", mode);
      runInNewContext(themeBootstrap(mode, policy.forcedTheme !== "light"), {
        document: { documentElement: element },
        localStorage: {
          getItem: (key: string) => storage.get(key) ?? null,
          setItem: vi.fn(),
        },
        matchMedia: () => ({ matches: false }),
      });
      const expected =
        mode === "off" || mode === "prepare" || choice === "dark"
          ? "dark"
          : "light";
      expect(element.dataset.arenaTheme).toBe(expected);
      expect(element.style.colorScheme).toBe(expected);
      expect(storage.get(ARENA_THEME_KEY)).toBe(choice);
      expect(themeBootstrap(mode, false)).toBe("");
    }
  });
  it("prepares existing browsers once without overwriting choices", () => {
    const store = new Map<string, string>();
    const localStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    };
    const prepare = () =>
      runInNewContext(themeBootstrap("prepare", true), {
        localStorage,
        document: {
          documentElement: {
            dataset: {},
            style: {},
            classList: { toggle: vi.fn() },
          },
        },
      });
    prepare();
    expect(store.get(ARENA_THEME_KEY)).toBe("dark");
    store.set(ARENA_THEME_KEY, "system");
    prepare();
    expect(store.get(ARENA_THEME_KEY)).toBe("system");
  });

  it.each([
    ["light", true, "light"],
    ["dark", false, "dark"],
    ["system", false, "light"],
    ["system", true, "dark"],
    [null, false, "light"],
    ["blocked", true, "dark"],
    ["blocked", false, "light"],
  ] as const)("paints %s with dark system %s as %s", (choice, dark, expected) => {
    const classes = new Map<string, boolean>();
    const documentElement = {
      dataset: {},
      style: {},
      classList: {
        toggle: (name: string, active: boolean) => classes.set(name, active),
      },
    };
    runInNewContext(themeBootstrap("pilot", true), {
      document: { documentElement },
      matchMedia: () => ({ matches: dark }),
      localStorage: {
        getItem() {
          if (choice === "blocked") throw new Error("Blocked");
          return choice;
        },
      },
    });
    expect(documentElement.dataset).toEqual({ arenaTheme: expected });
    expect(documentElement.style).toEqual({ colorScheme: expected });
    expect(classes.get("dark")).toBe(expected === "dark");
    expect(classes.get("light")).toBe(expected === "light");
  });
});
