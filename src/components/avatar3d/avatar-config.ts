// Avatar 3D config: pure data + validation, no three.js here so it can be
// imported from server and client code and unit-tested in node.

export const AVATAR_GENDERS = ["male", "female"] as const;
export type AvatarGender = (typeof AVATAR_GENDERS)[number];

export const SKIN_TONES = [
  { id: "s1", rgb: [1.14, 1.05, 1.02], hex: "#f4d2b8" },
  { id: "s2", rgb: [0.98, 0.85, 0.76], hex: "#e0ac86" },
  { id: "s3", rgb: [0.78, 0.58, 0.44], hex: "#c68a5f" },
  { id: "s4", rgb: [0.54, 0.36, 0.25], hex: "#9a6642" },
  { id: "s5", rgb: [0.34, 0.21, 0.14], hex: "#6b4128" },
  { id: "s6", rgb: [0.19, 0.12, 0.08], hex: "#40261a" },
] as const;
export type SkinId = (typeof SKIN_TONES)[number]["id"];

export const HAIR_COLORS = [
  { id: "h1", rgb: [0.06, 0.055, 0.055], hex: "#2a2523" },
  { id: "h2", rgb: [0.36, 0.21, 0.13], hex: "#6b4a34" },
  { id: "h3", rgb: [1.15, 0.88, 0.42], hex: "#c9a14a" },
  { id: "h4", rgb: [0.95, 0.36, 0.16], hex: "#b5532a" },
  { id: "h5", rgb: [0.85, 0.86, 0.9], hex: "#b9bcc2" },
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

export const MUSCLE_PRESETS = [
  { id: "slim", value: 0.1 },
  { id: "athletic", value: 0.4 },
  { id: "muscular", value: 0.72 },
  { id: "power", value: 1.0 },
] as const;
export type MusclePresetId = (typeof MUSCLE_PRESETS)[number]["id"];

export const DEFAULT_MUSCLE = 0.4;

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
  /** 0..1, muscular definition and athletic V-taper volume. */
  muscle: number;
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
      muscle: 0.4,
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
      muscle: 0.55,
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
      muscle: 0.7,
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
      muscle: 0.35,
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
      muscle: 0.45,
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

/** Stable 32-bit FNV-1a hash so uncustomized players always look the same. */
export function hashAvatarSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic realistic default derived from player id until customized. */
export function defaultAvatarConfigFromSeed(seed: string): AvatarConfig {
  const h = hashAvatarSeed(seed);
  const skin = SKIN_TONES[h % SKIN_TONES.length].id;
  const maleHairOptions: readonly HairStyleId[] = [
    "SimpleParted",
    "Buzzed",
    "none",
  ];
  const hair = maleHairOptions[(h >>> 4) % maleHairOptions.length];
  const hairColor = HAIR_COLORS[(h >>> 8) % HAIR_COLORS.length].id;
  const beard = ((h >>> 12) & 3) === 0;
  const muscle = MUSCLE_PRESETS[(h >>> 14) % MUSCLE_PRESETS.length].value;
  return {
    gender: "male",
    skin,
    hair,
    hairColor,
    beard,
    kit: "k1",
    kitOn: true,
    height: 1,
    muscle,
    belly: 0,
    bulk: 0,
  };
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
    muscle: clamp(raw.muscle, 0, 1, DEFAULT_MUSCLE),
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
