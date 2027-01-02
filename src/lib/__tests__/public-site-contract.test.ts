import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const projectRoot = resolve(__dirname, "../../..");

function readSource(path: string) {
  return readFileSync(resolve(projectRoot, path), "utf8");
}

function readLocale(locale: string) {
  return JSON.parse(readSource(`src/locales/${locale}.json`)) as Record<
    string,
    unknown
  >;
}

function objectKeys(value: unknown): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  return Object.keys(value as Record<string, unknown>).sort();
}

describe("public website production contract", () => {
  const homeSectionFiles = [
    "src/app/(public)/(website)/page.tsx",
    "src/app/(public)/(website)/_components/hero-section.tsx",
    "src/app/(public)/(website)/_components/home-action.tsx",
    "src/app/(public)/(website)/_components/game-closing.tsx",
    "src/app/(public)/(website)/_components/secretary-section.tsx",
    "src/app/(public)/(website)/_components/faq-section.tsx",
    "src/app/(public)/(website)/_components/plans-teaser-section.tsx",
    "src/app/(public)/(website)/_components/impact-section.tsx",
    "src/app/(public)/(website)/_components/club-section.tsx",
    "src/app/(public)/(website)/_components/roadmap-section.tsx",
    "src/app/(public)/(website)/_components/roadmap-board.tsx",
    "src/app/(public)/(website)/_components/match-week-screens.tsx",
    "src/app/(public)/(website)/_components/product-showcase-section.tsx",
    "src/app/(public)/(website)/_components/evolution-section.tsx",
    "src/app/(public)/(website)/_components/club-evolution-map.tsx",
    "src/app/(public)/(website)/_components/club-evolution-connectors.tsx",
    "src/app/(public)/(website)/_components/plans-section.tsx",
    "src/app/(public)/(website)/_components/guardrails-section.tsx",
    "src/app/(public)/(website)/_components/final-cta-section.tsx",
  ];
  const publicFiles = [
    ...homeSectionFiles,
    "src/app/(public)/(website)/contact/page.tsx",
    "src/app/(public)/(website)/pricing/page.tsx",
    "src/app/(public)/(website)/roadmap/page.tsx",
    "src/components/footer.tsx",
  ];

  it("does not expose placeholder or invalid home links", () => {
    const source = publicFiles.map(readSource).join("\n");
    const logo = readSource("src/components/logo.tsx");

    expect(source).not.toMatch(/href=["']#["']/);
    expect(source).not.toMatch(/href=["']home["']/);
    expect(logo).not.toContain('href === "home"');
    expect(logo).not.toContain("window.open(");
    expect(logo).toContain('cn("press relative flex"');
  });

  it("uses jogo as the PT-PT public vocabulary", () => {
    const source = [
      ...publicFiles.map(readSource),
      readSource("src/locales/pt.json"),
    ].join("\n");

    expect(source).not.toMatch(/pelada/i);
  });

  it("centralizes translated contact methods without an unconfigured Discord", () => {
    const source = readSource("src/app/(public)/(website)/contact/page.tsx");

    expect(source).toContain('useTranslations("contactPage")');
    expect(source).toContain("APP.SOCIAL.INSTAGRAM");
    expect(source).toContain("APP.SOCIAL.TWITTER");
    for (const host of ["instagram.com", "twitter.com", "x.com"]) {
      expect(source).not.toContain(host);
    }
    expect(source).not.toMatch(/Discord|MessageSquare/);
  });

  it("keeps the new contact copy aligned across every locale", () => {
    const locales = ["pt", "en", "es", "fr"].map(readLocale);
    const expectedKeys = objectKeys(locales[0].contactPage);

    expect(expectedKeys).toEqual([
      "backHome",
      "description",
      "methods",
      "title",
    ]);
    for (const locale of locales.slice(1)) {
      expect(objectKeys(locale.contactPage)).toEqual(expectedKeys);
      expect(
        objectKeys((locale.contactPage as Record<string, unknown>).methods),
      ).toEqual(
        objectKeys((locales[0].contactPage as Record<string, unknown>).methods),
      );
    }
  });

  it("omits unverified urgency and testimonial claims", () => {
    const source = homeSectionFiles.map(readSource).join("\n");

    expect(source).not.toContain("TestimonialsSection");
    expect(source).not.toContain('t("tickerStrong")');
    expect(source).not.toContain('t("ticker")');
  });

  it("keeps the public hero structured, progressive plans complete, and contact grid balanced", () => {
    const hero = readSource(
      "src/app/(public)/(website)/_components/hero-section.tsx",
    );
    const plans = readSource(
      "src/app/(public)/(website)/_components/plans-section.tsx",
    );
    const contact = readSource("src/app/(public)/(website)/contact/page.tsx");

    expect(hero).toContain("HomeAction");
    expect(hero).toContain("FREE_PLAN_LIMITS");
    expect(hero).toContain('t("example")');
    expect(plans).toContain("SELLABLE_PLAN_TIERS");
    expect(plans).toContain("/contact?plan=champion#champion");
    expect(contact).toContain("APP.CONTACT.SUPPORT_EMAIL");
    expect(contact).toContain('id="champion"');
    const styles = readSource("src/app/(public)/(website)/pages.css");
    expect(styles).toMatch(/\.site-contact[^{}]*\{[^}]*grid-template-columns/);
    expect(plans).toContain("PLAN_PRICING");
    expect(plans).toContain("PLAN_LIMITS");
  });

  it("tracks only the missing consent-gated public funnel events", () => {
    const landing = homeSectionFiles.map(readSource).join("\n");
    const auth = readSource("src/app/(mobile)/auth/page.tsx");

    expect(landing).toContain('logEvent("landing_cta_clicked"');
    expect(auth).toContain('logEvent("auth_started"');
    expect(landing).not.toContain('logEvent("team_created"');
    expect(landing).not.toContain('logEvent("event_created"');
  });
});

describe("homepage conversion and translation contract", () => {
  const base = "src/app/(public)/(website)";
  const home = readSource(`${base}/page.tsx`);
  it("shows product and pilot before pricing and keeps the signup path private", () => {
    expect(home).toMatch(
      /<HeroSection[\s\S]*<ProductShowcaseSection[\s\S]*<ImpactSection[\s\S]*<ClubSection[\s\S]*<SecretarySection[\s\S]*<RoadmapSection[\s\S]*<PlansTeaserSection[\s\S]*<FaqSection[\s\S]*<GameClosing/,
    );
    expect(home).not.toMatch(/MarqueeTicker|scrollYProgress/);
    const closing = readSource(`${base}/_components/game-closing.tsx`);
    expect(closing).not.toMatch(/waitlist\?email|<form/);
    expect(readSource(`${base}/_components/secretary-section.tsx`)).toContain(
      'href="/waitlist"',
    );
  });

  it("keeps every state of the roadmap on the tactics board", () => {
    const board = readSource(`${base}/_components/roadmap-board.tsx`);
    for (const state of ["live", "development", "early", "planned", "study"])
      expect(board).toContain(`state("${state}")`);
  });

  it("uses the public palettes across the home page and its portals", () => {
    const css = readSource("src/styles/globals.css");
    expect(css).toMatch(
      /html:not\(\.dark\),\s*html\[data-arena-theme="light"\]/,
    );
    const siteCss = readSource(`${base}/site.css`);
    expect(siteCss).toContain("--bg: #fbfbf7");
    expect(siteCss).toMatch(
      /\.site\[data-site-theme="dark"\]\s*\{[^}]*--bg: #08120e;/,
    );
    for (const component of ["hero", "secretary", "final-cta"]) {
      const section = readSource(
        `${base}/_components/${component}-section.tsx`,
      );
      expect(section).not.toMatch(/bg-\[#(?:06090d|103c2d)\]/i);
      expect(section).toMatch(/btn lime|HomeAction|text-arena-on-primary/);
    }
  });

  it.each([
    "pt",
    "en",
    "es",
    "fr",
  ])("provides an MP4 container and consistent sample squad for %s", locale => {
    const clip = readFileSync(
      resolve(projectRoot, `public/video/callup-${locale}.mp4`),
    );
    expect(clip.toString("ascii", 4, 8)).toBe("ftyp");
    const example = readLocale(locale).insideGame as {
      players: string[];
      player: string;
    };
    expect(new Set(example.players).size).toBe(10);
    expect(example.players[1]).toBe(example.player);
  });

  function signature(value: unknown): unknown {
    if (typeof value === "string") {
      expect(value.trim()).not.toBe("");
      return value.match(/\{\w+\}/g)?.sort() ?? [];
    }
    if (Array.isArray(value)) return value.map(signature);
    if (!value || typeof value !== "object") throw new Error("Missing message");
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, signature(v)]),
    );
  }

  it.each([
    "home",
    "touchline",
    "insideGame",
    "homeHero",
    "homeProduct",
    "homeSecretary",
    "homeAudience",
    "homePlans",
    "homeFaq",
    "homeClosing",
  ])("keeps all keys and placeholders aligned in %s", namespace => {
    const expected = signature(readLocale("pt")[namespace]);
    for (const locale of ["en", "es", "fr"]) {
      expect(signature(readLocale(locale)[namespace]), locale).toEqual(
        expected,
      );
    }
  });
});
