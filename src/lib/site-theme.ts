/** Appearance of the public website, chosen with the button in its header. */
export type SiteTheme = "light" | "dark";

export const SITE_THEME_COOKIE = "jogabola.site.appearance";

export function siteTheme(value: string | undefined): SiteTheme {
  return value === "dark" ? "dark" : "light";
}
