"use client";
import { useLocale, useNow } from "next-intl";
import type { CSSProperties } from "react";
import { ink, localDate, type PageData, publicData, readable } from "./model";
import { dateParts, entries, landingSections } from "./presentation";

export function useSiteData(name: string, page: PageData) {
  const locale = useLocale();
  const p = publicData(page);
  const now = localDate(useNow({ updateInterval: 60000 }));
  const games = p.agenda
    .filter(g => g.title && g.date)
    .sort((x, y) => x.date.localeCompare(y.date));
  const upcoming = games.filter(g => g.date >= now);
  const past = games.filter(g => g.date < now).reverse();
  const next = upcoming[0];
  return {
    name,
    p,
    locale,
    now,
    upcoming,
    past,
    next,
    nextParts: next ? dateParts(next.date, locale) : null,
    hasAgenda: p.sections.includes("agenda"),
    hasRoster: p.sections.includes("roster"),
    players: p.sections.includes("roster") ? entries(p.roster) : [],
    landing: landingSections(p),
    /** Every enabled block in the team's order; agenda and roster show as teasers. */
    blocks: p.sections.filter(k => {
      if (k === "agenda") return true;
      if (k === "roster") return entries(p.roster).length > 0;
      return landingSections(p).includes(k);
    }),
    sponsors: p.partners.filter(item => item.name),
    last: entries(p.history)[0],
  };
}
export type Site = ReturnType<typeof useSiteData>;

export function themeVars(page: PageData): CSSProperties {
  const [a, b, c] = page.colors[page.theme];
  return {
    "--club": a,
    "--title": readable(a, b),
    "--paper": b,
    "--highlight": c,
    "--onClub": ink(a),
    "--onPaper": ink(b),
    "--onHighlight": ink(c),
    "--pop": readable(c, b, 3),
    "--onPop": ink(readable(c, b, 3)),
  } as CSSProperties;
}
