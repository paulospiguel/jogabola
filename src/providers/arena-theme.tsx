"use client";

import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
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
    forcedTheme,
    customizable,
    preference,
    effectiveTheme,
    setPreference: (value: Appearance) => setTheme(value),
  };
}

function ThemeSync() {
  const { forcedTheme, effectiveTheme } = useArenaTheme();
  useLayoutEffect(() => {
    const root = document.documentElement;
    const theme =
      effectiveTheme ??
      (window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light");
    if (forcedTheme !== "light") root.dataset.arenaTheme = theme;
    else delete root.dataset.arenaTheme;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("light", theme === "light");
    root.style.colorScheme = theme;
  }, [forcedTheme, effectiveTheme]);
  return null;
}

export function ArenaThemeProvider({
  mode,
  children,
  nonce,
}: {
  mode: ArenaThemeMode;
  children: ReactNode;
  nonce?: string;
}) {
  const path = usePathname();
  const policy = appearancePolicy(path, mode);
  const script = themeBootstrap(mode, policy.forcedTheme !== "light");
  return (
    <ThemeProvider
      attribute="class"
      nonce={nonce}
      storageKey={ARENA_THEME_KEY}
      defaultTheme={policy.defaultTheme}
      forcedTheme={policy.forcedTheme}
      disableTransitionOnChange
      value={{ light: "light", dark: "dark" }}
    >
      {script && (
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Only static scripts from themeBootstrap.
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: script }} />
      )}
      <PilotContext.Provider value={policy}>
        <ThemeSync />
        {children}
      </PilotContext.Provider>
    </ThemeProvider>
  );
}
