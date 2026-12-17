import { z } from "zod";

export const teamPagePath = (slug: string) =>
  `/equipas/${encodeURIComponent(slug)}`;
export const themes = ["commercial", "recreational", "community"] as const;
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
export function initialPage(bio: string): PageData {
  return {
    theme: "commercial",
    colors: {
      commercial: ["#1036c7", "#faf8f3", "#ff6424"],
      recreational: ["#103844", "#fcf6eb", "#ef662e"],
      community: ["#12333e", "#f9f4e9", "#f76929"],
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
