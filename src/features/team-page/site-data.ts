"use client";
import { useLocale } from "next-intl";
import { type CSSProperties, useEffect, useState } from "react";
import { ink, localDate, type PageData, publicData, readable } from "./model";
import { dateParts, entries, landingSections } from "./presentation";

/** Starts at the server's time, so the countdown matches while hydrating. */
function useMinuteClock(serverNow?: number) {
  const [now, setNow] = useState(() => new Date(serverNow ?? Date.now()));
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = setInterval(tick, 60000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function useSiteData(name: string, page: PageData, serverNow?: number) {
  const locale = useLocale();
  const p = publicData(page);
  const now = localDate(useMinuteClock(serverNow));
  const games = p.agenda
    .filter(g => g.title && g.date)
    .sort((x, y) => x.date.localeCompare(y.date));
  const upcoming = games.filter(g => g.date >= now);
  const past = games.filter(g => g.date < now).reverse();
  const next = upcoming[0];
  const landing = landingSections(p);
  const onLanding = new Set<string>(landing);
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
    landing,
    /** Every enabled block in the team's order; agenda and roster show as teasers. */
    blocks: p.sections.filter(k => {
      if (k === "agenda") return true;
      if (k === "roster") return entries(p.roster).length > 0;
      return onLanding.has(k);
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
