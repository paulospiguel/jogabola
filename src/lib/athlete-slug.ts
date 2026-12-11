/**
 * URL slug for an athlete profile: `<name>-<key>`, e.g. `andre-pinto-1k9x2ab`.
 *
 * The key is a short, deterministic hash of the user id, so two athletes with
 * the same name never collide and the id itself is not exposed. Resolution only
 * looks at the key, so links keep working if the athlete changes name.
 */

const KEY_LENGTH = 7;

function hashKey(id: string): string {
  // FNV-1a, 32 bit.
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36).padStart(KEY_LENGTH, "0");
}

function nameSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

export function athleteSlug(name: string | null | undefined, id: string) {
  return [nameSlug(name ?? "") || "atleta", hashKey(id)].join("-");
}

export function athleteProfileHref(
  player: { id: string | number; name?: string | null },
  hash = "",
) {
  return `/arena/squads/player/${athleteSlug(player.name, String(player.id))}${hash}`;
}

/** True when `param` is the raw id (legacy links) or a slug built from `id`. */
export function matchesAthleteParam(param: string, id: string): boolean {
  if (param === id) return true;
  const key = hashKey(id);
  return param === key || param.endsWith(`-${key}`);
}
