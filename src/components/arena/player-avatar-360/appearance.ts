export type HairStyle = "short" | "buzz" | "long" | "curly" | "bald";

export interface PlayerAppearance {
  skin: number;
  hair: number;
  hairStyle: HairStyle;
}

const SKINS = [0xf1c9a5, 0xd9a577, 0xb97a52, 0x8d5a3b, 0x6b4129, 0xe7b995];
const HAIRS = [0x1c1612, 0x3a2a1d, 0x6b4a2b, 0xb98a4a, 0x2b2b2e];
const STYLES: HairStyle[] = ["short", "buzz", "long", "curly", "short", "bald"];

/** Stable 32-bit string hash (FNV-1a) so a player always looks the same. */
export function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Default look derived from the player id until the athlete customises it. */
export function appearanceFromSeed(seed: string): PlayerAppearance {
  const h = hashSeed(seed);
  return {
    skin: SKINS[h % SKINS.length],
    hair: HAIRS[(h >>> 4) % HAIRS.length],
    hairStyle: STYLES[(h >>> 8) % STYLES.length],
  };
}
