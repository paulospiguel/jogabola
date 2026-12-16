import type { PageData } from "./model";

export type Section = PageData["sections"][number];
export type TextSection = Exclude<Section, "agenda" | "gallery" | "partners">;

export function isMainSection(key: Section) {
  return key === "agenda" || key === "roster" || key === "history";
}

export function homeSections(p: PageData) {
  return p.sections.filter(
    (k): k is "stats" | "gallery" | "scorers" | "trophies" =>
      !isMainSection(k) &&
      k !== "partners" &&
      (k === "gallery"
        ? p.gallery.length > 0
        : typeof p[k] === "string" && !!p[k].trim()),
  );
}

export function entries(text: string) {
  const counts = new Map<string, number>();
  return text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const [label, ...rest] = line.split("|");
      const count = counts.get(line) ?? 0;
      counts.set(line, count + 1);
      return {
        id: `${line}:${count}`,
        label: label.trim(),
        detail: rest.join("|").trim(),
      };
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
export function sectionFromHash(hash: string, enabled: Section[]) {
  return enabled.find(k => hash === `#team-${k}`) ?? "overview";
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
