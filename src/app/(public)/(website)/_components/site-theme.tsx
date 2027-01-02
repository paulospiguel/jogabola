"use client";

import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from "react";
import { SITE_THEME_COOKIE, type SiteTheme } from "@/lib/site-theme";

const ONE_YEAR = 60 * 60 * 24 * 365;

const ThemeContext = createContext<{ theme: SiteTheme; toggle: () => void }>({
  theme: "light",
  toggle: () => {},
});

/**
 * Appearance of the public pages. It is independent of the Arena preference and
 * the server reads the cookie, so the first paint already has the right palette.
 */
export function SiteFrame({
  initialTheme,
  children,
}: {
  initialTheme: SiteTheme;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState(initialTheme);
  const value = useMemo(
    () => ({
      theme,
      toggle() {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store is not available in every supported browser.
        document.cookie = `${SITE_THEME_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
      },
    }),
    [theme],
  );
  return (
    <ThemeContext.Provider value={value}>
      <div
        className="site flex min-h-screen w-full flex-col"
        data-site-theme={theme}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function SiteThemeToggle() {
  const t = useTranslations("home.nav");
  const { theme, toggle } = useContext(ThemeContext);
  const Icon = theme === "dark" ? Sun : Moon;
  const label = t(theme === "dark" ? "light" : "dark");
  return (
    <button
      type="button"
      className="ico press"
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      <Icon className="i" aria-hidden />
    </button>
  );
}
