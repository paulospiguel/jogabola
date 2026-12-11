export const DEFAULT_TEAM_CATEGORY_SLUGS = [
  "recreational",
  "amateur",
  "veterans",
] as const;

export type DefaultTeamCategorySlug =
  (typeof DEFAULT_TEAM_CATEGORY_SLUGS)[number];

const DEFAULT_SLUG_SET: ReadonlySet<string> = new Set(
  DEFAULT_TEAM_CATEGORY_SLUGS,
);

export function isDefaultTeamCategorySlug(
  slug: string,
): slug is DefaultTeamCategorySlug {
  return DEFAULT_SLUG_SET.has(slug);
}

export function normalizeCategoryName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function toCategorySlug(name: string): string {
  return normalizeCategoryName(name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
