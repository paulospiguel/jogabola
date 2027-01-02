import { z } from "zod";

export const teamPagePath = (slug: string) =>
  `/teams/${encodeURIComponent(slug)}`;
export const viewPath = (slug: string, view: "home" | "roster" | "calendar") =>
  view === "home" ? teamPagePath(slug) : `${teamPagePath(slug)}/${view}`;
export const themes = ["commercial", "recreational", "community"] as const;
export const views = ["home", "roster", "calendar"] as const;
export type View = (typeof views)[number];
/** "auto" follows the language the visitor uses in the app. */
export const languages = ["auto", "pt", "en", "es", "fr"] as const;
export const sections = [
  "agenda",
  "roster",
  "history",
  "stats",
  "scorers",
  "gallery",
  "trophies",
  "partners",
] as const;
export const placements = [
  "chest",
  "left",
  "right",
  "back",
  "partner",
] as const;
export const patterns = [
  "plain",
  "sash",
  "stripes",
  "hoops",
  "halves",
  "chevron",
  "centre",
  "checks",
] as const;
export const sleeves = ["shortSleeves", "longSleeves"] as const;
export const collars = ["roundNeck", "vNeck", "polo"] as const;
const kitSchema = z.object({
  sleeves: z.enum(sleeves),
  collar: z.enum(collars),
  cuffs: z.boolean(),
  contrastSleeves: z.boolean(),
  shoulderStripes: z.boolean(),
  sidePanels: z.boolean(),
});
export type Kit = z.infer<typeof kitSchema>;
export const defaultKit: Kit = {
  sleeves: "shortSleeves",
  collar: "roundNeck",
  cuffs: true,
  contrastSleeves: false,
  shoulderStripes: false,
  sidePanels: false,
};
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const palette = z.tuple([color, color, color]);
const image = z
  .string()
  .max(260000)
  .regex(/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/)
  .or(z.literal(""));
const url = z
  .string()
  .url()
  .max(500)
  .regex(/^https:\/\//i)
  .or(z.literal(""));
const label = z.string().trim().max(90);
const amount = z.number().finite().min(0).max(10000000);
export const pageSchema = z
  .object({
    theme: z.enum(themes),
    colors: z.object({
      commercial: palette,
      recreational: palette,
      community: palette,
    }),
    // Pages saved before this setting have no value, which means "auto".
    language: z.enum(languages).optional(),
    bio: z.string().max(450),
    logo: image,
    photo: image,
    instagram: url,
    email: z
      .string()
      .email()
      .max(200)
      .regex(/^[\w.+-]+@[\w.-]+$/)
      .or(z.literal("")),
    pattern: z.enum(patterns),
    kit: kitSchema.optional(),
    sections: z.array(z.enum(sections)).max(sections.length),
    agenda: z
      .array(
        z.object({
          title: label,
          date: z
            .string()
            .regex(/^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/)
            .refine(v => z.string().date().safeParse(v.slice(0, 10)).success)
            .or(z.literal("")),
          place: label,
        }),
      )
      .max(30),
    roster: z.string().max(2000),
    history: z.string().max(3000),
    stats: z.string().max(1200),
    scorers: z.string().max(1200),
    trophies: z.string().max(1200),
    gallery: z.array(image).max(8),
    partners: z
      .array(
        z.object({
          name: label,
          role: label,
          position: z.enum(placements),
          url,
          logo: image,
          offer: label,
        }),
      )
      .max(30),
    campaign: label,
    goal: amount,
    raised: amount,
    benefit: z.string().max(260),
    support: z.boolean(),
  })
  .refine(p => new Set(p.sections).size === p.sections.length)
  .refine(p => JSON.stringify(p).length < 780000)
  .refine(p => {
    const slots = p.partners
      .filter(s => s.position !== "partner")
      .map(s => s.position);
    return new Set(slots).size === slots.length;
  });
export type PageData = z.infer<typeof pageSchema>;
export type Palette = PageData["colors"]["commercial"];
export interface Preset {
  key: string;
  colors: Palette;
}
export const presets: Record<(typeof themes)[number], Preset[]> = {
  commercial: [
    { key: "night", colors: ["#0b1d4d", "#eef1f8", "#ffc400"] },
    { key: "grass", colors: ["#0d4a2f", "#f1f7f2", "#ffd23f"] },
    { key: "crimson", colors: ["#7a0c1e", "#faf3f1", "#ffb703"] },
    { key: "ocean", colors: ["#06304f", "#eef6fa", "#2ee6c5"] },
    { key: "mono", colors: ["#111418", "#f3f4f6", "#ff4d2e"] },
  ],
  recreational: [
    { key: "neon", colors: ["#6d4aff", "#070b16", "#00e5ff"] },
    { key: "plasma", colors: ["#ff2d7a", "#0a0a12", "#ffd400"] },
    { key: "aurora", colors: ["#00b894", "#06130f", "#7cffcb"] },
    { key: "solar", colors: ["#ff6a00", "#0d0906", "#ffd166"] },
    { key: "ice", colors: ["#3a7bff", "#050a14", "#9be7ff"] },
  ],
  community: [
    { key: "sunny", colors: ["#0f7a4a", "#fff6dc", "#ff5a36"] },
    { key: "candy", colors: ["#6d28d9", "#fdf2f8", "#f59e0b"] },
    { key: "sea", colors: ["#0e7490", "#ecfeff", "#ff7a59"] },
    { key: "clay", colors: ["#b4482a", "#fff4e8", "#1f7a8c"] },
    { key: "lime", colors: ["#1a1a2e", "#f4ffe0", "#7ed321"] },
  ],
};
export function initialPage(bio: string): PageData {
  return {
    theme: "commercial",
    colors: {
      commercial: presets.commercial[0].colors,
      recreational: presets.recreational[0].colors,
      community: presets.community[0].colors,
    },
    bio: bio.slice(0, 450),
    logo: "",
    photo: "",
    email: "",
    instagram: "",
    pattern: "sash",
    sections: [...sections],
    agenda: [],
    roster: "",
    history: "",
    stats: "",
    scorers: "",
    trophies: "",
    gallery: [],
    partners: [],
    campaign: "",
    goal: 0,
    raised: 0,
    benefit: "",
    support: false,
  };
}
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
export function ink(hex: string) {
  return luminance(hex) > Math.sqrt(0.0525) - 0.05 ? "#000000" : "#ffffff";
}
export function readable(fg: string, bg: string, threshold = 4.5) {
  const a = luminance(fg) + 0.05,
    b = luminance(bg) + 0.05;
  return Math.max(a, b) / Math.min(a, b) >= threshold ? fg : ink(bg);
}
export function publicData(page: PageData) {
  const p = { ...page };
  for (const key of sections)
    if (!p.sections.includes(key)) {
      if (key === "agenda") p.agenda = [];
      else if (key === "partners") p.partners = [];
      else if (key === "gallery") p.gallery = [];
      else p[key] = "";
    }
  if (!p.support)
    Object.assign(p, { campaign: "", goal: 0, raised: 0, benefit: "" });
  return p;
}

export function localDate(date: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Lisbon",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(date)
    .replace(" ", "T");
}

export function complete(page: PageData) {
  const p = publicData(page);
  return (
    (!p.support || !!(p.email && p.campaign.trim())) &&
    p.partners.every(s => s.name.trim()) &&
    p.agenda.every(g => g.date && g.title.trim())
  );
}
