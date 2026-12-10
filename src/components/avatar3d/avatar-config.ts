// Avatar 3D config: pure data + validation, no three.js here so it can be
// imported from server and client code and unit-tested in node.

export const AVATAR_GENDERS = ["male", "female"] as const;
export type AvatarGender = (typeof AVATAR_GENDERS)[number];

export const SKIN_TONES = [
  { id: "s1", rgb: [1.1, 1.0, 0.96], hex: "#f1c9a5" },
  { id: "s2", rgb: [0.95, 0.82, 0.74], hex: "#e0ac86" },
  { id: "s3", rgb: [0.78, 0.6, 0.48], hex: "#c68a5f" },
  { id: "s4", rgb: [0.55, 0.38, 0.3], hex: "#9a6642" },
  { id: "s5", rgb: [0.34, 0.22, 0.18], hex: "#6b4128" },
  { id: "s6", rgb: [0.2, 0.13, 0.11], hex: "#40261a" },
] as const;
export type SkinId = (typeof SKIN_TONES)[number]["id"];

export const HAIR_COLORS = [
  { id: "h1", rgb: [0.07, 0.065, 0.065], hex: "#2a2523" },
  { id: "h2", rgb: [0.7, 0.55, 0.45], hex: "#6b4a34" },
  { id: "h3", rgb: [1.9, 1.5, 0.75], hex: "#c9a14a" },
  { id: "h4", rgb: [1.8, 0.8, 0.45], hex: "#b5532a" },
  { id: "h5", rgb: [1.3, 1.3, 1.35], hex: "#b9bcc2" },
] as const;
export type HairColorId = (typeof HAIR_COLORS)[number]["id"];

export const HAIR_STYLES = {
  male: ["Buzzed", "SimpleParted"],
  female: ["Long", "Buns", "BuzzedFemale"],
} as const;
export type HairStyleId = "none" | (typeof HAIR_STYLES)[AvatarGender][number];

export const KITS = [
  { id: "k1", shirt: "#1f9d4d", shorts: "#0e2a1a", socks: "#1f9d4d" },
  { id: "k2", shirt: "#2563eb", shorts: "#0b1b3d", socks: "#2563eb" },
  { id: "k3", shirt: "#d6322e", shorts: "#2a0f0f", socks: "#d6322e" },
  { id: "k4", shirt: "#f2c318", shorts: "#1a1a1a", socks: "#f2c318" },
  { id: "k5", shirt: "#eef1f5", shorts: "#1c2431", socks: "#eef1f5" },
] as const;
export type KitId = (typeof KITS)[number]["id"];

export const HEIGHT_RANGE = { min: 0.9, max: 1.08, base: 178 } as const;

export interface AvatarConfig {
  gender: AvatarGender;
  skin: SkinId;
  hair: HairStyleId;
  hairColor: HairColorId;
  beard: boolean;
  kit: KitId;
  kitOn: boolean;
  /** Height multiplier (HEIGHT_RANGE). */
  height: number;
  /** 0..1, abdominal circumference. */
  belly: number;
  /** 0..1, overall body bulk. */
  bulk: number;
}

export const AVATAR_PRESETS: ReadonlyArray<{
  id: string;
  config: AvatarConfig;
}> = [
  {
    id: "base1",
    config: {
      gender: "male",
      skin: "s1",
      hair: "SimpleParted",
      hairColor: "h2",
      beard: false,
      kit: "k2",
      kitOn: true,
      height: 1,
      belly: 0,
      bulk: 0,
    },
  },
  {
    id: "base2",
    config: {
      gender: "male",
      skin: "s3",
      hair: "Buzzed",
      hairColor: "h1",
      beard: true,
      kit: "k1",
      kitOn: true,
      height: 1,
      belly: 0,
      bulk: 0,
    },
  },
  {
    id: "base3",
    config: {
      gender: "male",
      skin: "s5",
      hair: "Buzzed",
      hairColor: "h1",
      beard: false,
      kit: "k3",
      kitOn: true,
      height: 1,
      belly: 0,
      bulk: 0,
    },
  },
  {
    id: "base4",
    config: {
      gender: "female",
      skin: "s2",
      hair: "Long",
      hairColor: "h3",
      beard: false,
      kit: "k4",
      kitOn: true,
      height: 1,
      belly: 0,
      bulk: 0,
    },
  },
  {
    id: "base5",
    config: {
      gender: "female",
      skin: "s5",
      hair: "Buns",
      hairColor: "h1",
      beard: false,
      kit: "k1",
      kitOn: true,
      height: 1,
      belly: 0,
      bulk: 0,
    },
  },
];

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = AVATAR_PRESETS[1].config;

const clamp = (n: unknown, min: number, max: number, fallback: number) =>
  typeof n === "number" && Number.isFinite(n)
    ? Math.min(max, Math.max(min, n))
    : fallback;

function pick<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === "string" &&
    (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

/** Validates untrusted data (storage, API). Returns null when not an object. */
export function sanitizeAvatarConfig(input: unknown): AvatarConfig | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const gender = pick(raw.gender, AVATAR_GENDERS, "male");
  const hair = pick<HairStyleId>(
    raw.hair,
    ["none", ...HAIR_STYLES[gender]],
    HAIR_STYLES[gender][0],
  );
  return {
    gender,
    skin: pick(
      raw.skin,
      SKIN_TONES.map(s => s.id),
      "s3",
    ),
    hair,
    hairColor: pick(
      raw.hairColor,
      HAIR_COLORS.map(s => s.id),
      "h1",
    ),
    beard: gender === "male" && raw.beard === true,
    kit: pick(
      raw.kit,
      KITS.map(k => k.id),
      "k1",
    ),
    kitOn: raw.kitOn !== false,
    height: clamp(raw.height, HEIGHT_RANGE.min, HEIGHT_RANGE.max, 1),
    belly: clamp(raw.belly, 0, 1, 0),
    bulk: clamp(raw.bulk, 0, 1, 0),
  };
}

const storageKey = (userId: string) => `jb:avatar3d:v1:${userId}`;

export function loadAvatarConfig(userId: string): AvatarConfig | null {
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    return raw ? sanitizeAvatarConfig(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveAvatarConfig(userId: string, config: AvatarConfig): void {
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(config));
  } catch {
    // Storage may be blocked (private mode); the avatar just won't persist.
  }
}
