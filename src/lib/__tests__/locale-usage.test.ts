import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import pt from "@/locales/pt.json";

function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /(?<!\.test)\.tsx?$/u.test(path) ? [path] : [];
  });
}

function exists(key: string) {
  let node: unknown = pt;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null || !(part in node))
      return false;
    node = Reflect.get(node, part);
  }
  return true;
}

describe("locale usage", () => {
  it("has a message for every literal key used in the source", () => {
    const missing: string[] = [];
    for (const file of sources("src")) {
      const source = readFileSync(file, "utf8");
      const namespaces = new Map<string, string[]>();
      for (const [, name, namespace = ""] of source.matchAll(
        /(\w+)\s*=\s*(?:await\s+)?(?:use|get)Translations\(\s*(?:"([\w.]+)")?\s*\)/gu,
      ))
        namespaces.set(name, [...(namespaces.get(name) ?? []), namespace]);

      for (const [name, spaces] of namespaces) {
        const calls = new RegExp(
          `(?<![\\w.])${name}(?:\\.rich|\\.raw)?\\(\\s*"([\\w.]+)"`,
          "gu",
        );
        for (const [, key] of source.matchAll(calls))
          if (!spaces.some(space => exists(space ? `${space}.${key}` : key)))
            missing.push(`${file}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
