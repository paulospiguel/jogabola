"use client";

import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useState,
} from "react";
import {
  type Appearance,
  ARENA_THEME_KEY,
  type ArenaThemeMode,
  appearancePolicy,
  themeBootstrap,
} from "@/lib/arena-theme";
import { ThemeProvider } from "./theme.provider";

const PilotContext = createContext<ReturnType<typeof appearancePolicy>>(
  appearancePolicy("/", "standard"),
);

export function useArenaTheme() {
  const { enabled, customizable, forcedTheme, defaultTheme } =
    useContext(PilotContext);
  const { theme, systemTheme, setTheme } = useTheme();
  const preference: Appearance =
    theme === "light" || theme === "dark" || theme === "system"
      ? theme
      : defaultTheme;
  const effectiveTheme =
    forcedTheme ?? (preference === "system" ? systemTheme : preference);
  return {
    enabled,
    customizable,
    preference,
    effectiveTheme,
    setPreference: (value: Appearance) => setTheme(value),
  };
}

function ThemeSync() {
  const { customizable, effectiveTheme } = useArenaTheme();
  useLayoutEffect(() => {
    const root = document.documentElement;
    const theme =
      effectiveTheme ??
      (window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light");
    if (customizable) root.dataset.arenaTheme = theme;
    else delete root.dataset.arenaTheme;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("light", theme === "light");
    root.style.colorScheme = theme;
  }, [customizable, effectiveTheme]);
  return null;
}

export function ArenaThemeProvider({
  mode,
  children,
}: {
  mode: ArenaThemeMode;
  children: ReactNode;
}) {
  const path = usePathname();
  const policy = appearancePolicy(path, mode);
  // Only the first (server) render needs the pre-paint script. Keeping it fixed
  // avoids mounting a <script> on the client during route changes, which React
  // warns about and never executes.
  const [script] = useState(() => themeBootstrap(mode, policy.customizable));
  return (
    <ThemeProvider
      attribute="class"
      storageKey={ARENA_THEME_KEY}
      defaultTheme={policy.defaultTheme}
      forcedTheme={policy.forcedTheme}
      disableTransitionOnChange
      value={{ light: "light", dark: "dark" }}
    >
      {script && (
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Only static scripts from themeBootstrap.
        <script dangerouslySetInnerHTML={{ __html: script }} />
      )}
      <PilotContext.Provider value={policy}>
        <ThemeSync />
        {children}
      </PilotContext.Provider>
    </ThemeProvider>
  );
}
