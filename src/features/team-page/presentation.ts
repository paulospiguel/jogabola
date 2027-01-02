import type { PageData } from "./model";

export type Section = PageData["sections"][number];
export type TextSection = Exclude<Section, "agenda" | "gallery" | "partners">;

/** Sections that live on their own page; the others are blocks of the landing page. */
export function hasOwnPage(key: Section): key is "agenda" | "roster" {
  return key === "agenda" || key === "roster";
}

export type LandingKey = Exclude<Section, "agenda" | "roster">;

/** Blocks of the landing page, in the order the team chose, without empty ones. */
export function landingSections(p: PageData): LandingKey[] {
  return p.sections.filter(
    (k): k is LandingKey =>
      !hasOwnPage(k) &&
      (k === "gallery"
        ? p.gallery.length > 0
        : k === "partners"
          ? p.partners.some(item => item.name)
          : !!p[k].trim()),
  );
}

/** Stable list keys from the content; repeated items get a counter. */
export function keyed<T>(items: readonly T[], key: (item: T) => string) {
  const counts = new Map<string, number>();
  return items.map(item => {
    const base = key(item);
    const count = counts.get(base) ?? 0;
    counts.set(base, count + 1);
    return { id: `${base}:${count}`, item };
  });
}

export function entries(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
  return keyed(lines, line => line).map(({ id, item }) => {
    const [label, ...rest] = item.split("|");
    return { id, label: label.trim(), detail: rest.join("|").trim() };
  });
}
export function leaderboard(text: string) {
  const scores = entries(text)
    .map(row => ({
      ...row,
      score: /^\d{1,6}$/.test(row.detail) ? Number(row.detail) : -1,
    }))
    .sort((a, b) => b.score - a.score);
  let rank = 0;
  return scores.map((row, i) => {
    if (row.score !== scores[i - 1]?.score) rank = i + 1;
    return { ...row, rank: row.score < 0 ? null : rank };
  });
}
export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .map(word => Array.from(word)[0])
    .join("")
    .toUpperCase();
}
export function dateParts(value: string, locale: string) {
  const d = new Date(`${value}Z`);
  const format = (opts: Intl.DateTimeFormatOptions) =>
    d.toLocaleDateString(locale, { ...opts, timeZone: "UTC" });
  return {
    day: value.slice(8, 10),
    month: format({ month: "short" }).replace(".", ""),
    full: format({
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    hour: value.slice(11, 16),
  };
}
