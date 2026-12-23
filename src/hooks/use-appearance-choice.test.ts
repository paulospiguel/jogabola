import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAppearanceChoice } from "./use-appearance-choice";

const state = vi.hoisted(() => ({
  theme: {
    enabled: true,
    customizable: true,
    preference: "system",
    effectiveTheme: "dark",
    setPreference: vi.fn(),
  },
  analytics: { clientReady: true, analyticsAllowed: true, logEvent: vi.fn() },
}));
vi.mock("@/providers/arena-theme", () => ({
  useArenaTheme: () => state.theme,
}));
vi.mock("@/providers/analytics", () => ({
  useAnalytics: () => state.analytics,
}));
function choices() {
  let choose!: ReturnType<typeof useAppearanceChoice>["choose"];
  function Consumer() {
    choose = useAppearanceChoice().choose;
    return null;
  }
  renderToStaticMarkup(createElement(Consumer));
  return choose;
}
describe("appearance choices in onboarding and Arena", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("window", { innerWidth: 390 });
    Object.assign(state.theme, {
      enabled: true,
      customizable: true,
      effectiveTheme: "dark",
    });
    Object.assign(state.analytics, {
      clientReady: true,
      analyticsAllowed: true,
    });
  });
  afterEach(() => vi.unstubAllGlobals());
  it("ignores passive changes and records deliberate choices once", () => {
    choices();
    state.theme.effectiveTheme = "light";
    const choose = choices();
    choose("system");
    expect(state.analytics.logEvent).not.toHaveBeenCalled();
    choose("dark");
    expect(state.analytics.logEvent).toHaveBeenCalledExactlyOnceWith(
      "arena_theme_changed",
      "dark",
      { preference: "system", theme: "light", viewport: "small" },
    );
  });
  it("applies the user's preference without telemetry outside a consented, ready pilot", () => {
    state.analytics.analyticsAllowed = false;
    choices()("light");
    state.analytics.analyticsAllowed = true;
    state.analytics.clientReady = false;
    choices()("light");
    state.analytics.clientReady = true;
    state.theme.enabled = false;
    choices()("light");
    state.theme.customizable = false;
    choices()("light");
    expect(state.theme.setPreference).toHaveBeenCalledTimes(3);
    expect(state.analytics.logEvent).not.toHaveBeenCalled();
  });
});
