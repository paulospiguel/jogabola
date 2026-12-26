"use client";

import { viewportClass } from "@/lib/arena-task";
import type { Appearance } from "@/lib/arena-theme";
import { useAnalytics } from "@/providers/analytics";
import { useArenaTheme } from "@/providers/arena-theme";

// Only explicit choices pass this boundary. System and storage updates are passive.
export function useAppearanceChoice() {
  const { enabled, customizable, preference, effectiveTheme, setPreference } =
    useArenaTheme();
  const { clientReady, analyticsAllowed, logEvent } = useAnalytics();
  function choose(value: Appearance) {
    if (!customizable || value === preference) return;
    setPreference(value);
    if (enabled && clientReady && analyticsAllowed && effectiveTheme) {
      logEvent("arena_theme_changed", value, {
        theme: effectiveTheme,
        preference,
        viewport: viewportClass(window.innerWidth),
      });
    }
  }

  return { preference, effectiveTheme, customizable, choose };
}
