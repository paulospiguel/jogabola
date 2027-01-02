import { describe, expect, it } from "vitest";
import { ARENA_THEME_KEY, themeBootstrap } from "../arena-theme";

function run(stored: string | null, osDark: boolean) {
  const root = {
    dataset: {} as Record<string, string>,
    style: {} as Record<string, string>,
    classes: new Set<string>(),
    classList: {
      toggle(name: string, on: boolean) {
        if (on) root.classes.add(name);
        else root.classes.delete(name);
      },
    },
  };
  const script = themeBootstrap("standard", true);
  new Function("localStorage", "matchMedia", "document", script)(
    {
      getItem: (key: string) => (key === ARENA_THEME_KEY ? stored : null),
      setItem: () => {},
    },
    () => ({ matches: osDark }),
    { documentElement: root },
  );
  return { theme: root.dataset.arenaTheme, dark: root.classes.has("dark") };
}

describe("theme bootstrap script", () => {
  it("follows the operating system when the choice is system", () => {
    expect(run("system", false)).toEqual({ theme: "light", dark: false });
    expect(run("system", true)).toEqual({ theme: "dark", dark: true });
  });

  it("respects an explicit light or dark choice over the system", () => {
    expect(run("light", true)).toEqual({ theme: "light", dark: false });
    expect(run("dark", false)).toEqual({ theme: "dark", dark: true });
  });

  it("starts light when nothing was saved, whatever the system", () => {
    expect(run(null, true)).toEqual({ theme: "light", dark: false });
  });
});
