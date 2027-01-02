import { describe, expect, it } from "vitest";
import en from "@/locales/en.json";
import es from "@/locales/es.json";
import fr from "@/locales/fr.json";
import pt from "@/locales/pt.json";

function flatten(node: unknown, path = ""): [string, string][] {
  if (typeof node === "string") return [[path, node]];
  if (typeof node !== "object" || node === null) return [];
  return Object.entries(node).flatMap(([key, value]) =>
    flatten(value, path ? `${path}.${key}` : key),
  );
}

/** ICU argument names and rich-text tags; plural branches differ by language. */
function tokens(message: string) {
  const found =
    message.match(
      /(?<!(?:=\d+|one|other)\s*)\{\s*\w+\s*(?=[,}])|<\/?\w+\/?>/gu,
    ) ?? [];
  return [...new Set(found.map(token => token.replace(/\s/gu, "")))].sort();
}

const base = new Map(flatten(pt));

describe("locale messages", () => {
  it.each(
    Object.entries({ en, es, fr }),
  )("%s has the keys, arguments and tags of pt", (_, messages) => {
    const translated = new Map(flatten(messages));
    expect([...translated.keys()].sort()).toEqual([...base.keys()].sort());
    const different = [...translated].filter(
      ([key, message]) =>
        tokens(message).join() !== tokens(base.get(key) ?? "").join(),
    );
    expect(different).toEqual([]);
  });

  it("addresses people as « tu » in French", () => {
    // Legal texts stay formal; the other two are a real plural and an address.
    const allowed =
      /^legal\.|^homeSecretary\.demo\.silentDraft$|^homePage\.finalCta\.emailPlaceholder$/u;
    const formal =
      /(?<!\p{L})(?:vous|votre|vos|vôtres?|(?!(?:chez|assez|nez)(?!\p{L}))\p{L}+ez)(?!\p{L})/iu;
    const found = flatten(fr).filter(
      ([key, message]) =>
        !allowed.test(key) &&
        formal.test(message.replace(/rendez-vous/giu, "")),
    );
    expect(found).toEqual([]);
  });
});
