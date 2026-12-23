import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "postcss";
import { describe, expect, it } from "vitest";
import { cn } from "./utils";

const arenaPaths = [
  "src/app/(mobile)/(protected)/arena",
  "src/components/arena",
];
const textToken =
  /^var\(--text-arena-(label|meta|body|section|heading|display)\)$/u;
const radiusToken = /^var\(--radius-arena-(badge|control|card|pill)\)$/u;
const baseRadius =
  /^rounded(?:-(?:t|r|b|l|s|e|tl|tr|bl|br|ss|se|es|ee))?-(?:arena-(?:badge|control|card)|full|none)$/u;
const legacyText =
  /(?<![\w-])text-(?:xs|sm|base|lg|(?:[2-9])?xl|\[(?:size:|length:|calc\(|min\(|max\(|clamp\(|[\d.]+(?:px|rem|em|v[wh]|cq[wh]|%))[^\]]*\])(?![\w-])/gu;
const cssLength = /[\d.]+(?:px|rem|em|v[wh]|sv[wh]|cq[wh]|%)/u;
const radiusProperties =
  /^border-(?:(?:top|right|bottom|left|start|end)-)*radius$/u;

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(css|tsx)$/u.test(path) ? [path] : [];
  });
}

describe("Arena visual scale", () => {
  it("uses the Arena type scale and radii throughout the Arena sources", () => {
    const failures: string[] = [];

    for (const file of arenaPaths.flatMap(sourceFiles)) {
      const source = readFileSync(file, "utf8");
      if (file.endsWith(".tsx")) {
        for (const match of source.matchAll(legacyText)) {
          failures.push(`${file}: ${match[0]}`);
        }
        for (const match of source.matchAll(
          /(?<![\w-])rounded(?:-(?:[\w-]+|\[[^\]]+\]))*/gu,
        )) {
          if (!baseRadius.test(match[0])) failures.push(`${file}: ${match[0]}`);
        }
        continue;
      }

      parse(source, { from: file }).walkDecls(declaration => {
        const { prop, value } = declaration;
        const invalidSize =
          prop === "font-size" && !textToken.test(value) && value !== "inherit";
        const invalidShorthand =
          prop === "font" && cssLength.test(value.split("/")[0]);
        const invalidRadius =
          radiusProperties.test(prop) &&
          value
            .split(/[\s/]+/u)
            .some(
              part =>
                part !== "0" && part !== "inherit" && !radiusToken.test(part),
            );

        if (invalidSize || invalidShorthand || invalidRadius) {
          failures.push(
            `${file}:${declaration.source?.start?.line} ${prop}: ${value}`,
          );
        }
      });
    }

    expect(failures).toEqual([]);
  });

  it("merges sizes and radii without discarding the text color", () => {
    expect(
      cn(
        "text-arena-label text-arena-text rounded-arena-badge",
        "text-arena-body rounded-arena-control",
      ),
    ).toBe("text-arena-text text-arena-body rounded-arena-control");
  });
});
