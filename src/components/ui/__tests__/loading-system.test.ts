import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextIntlClientProvider } from "next-intl";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";
import { LoadingStatus, PageLoader } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";

const SRC = path.resolve(__dirname, "../../..");

// Live dots and decorative icons; none of these stands for a wait.
const DECORATIVE_PULSE = [
  "app/(mobile)/(athlete)/event/[id]/_components/athlete-event-header.tsx",
  "app/(mobile)/(protected)/arena/events/[id]/_components/event-teams-tab.tsx",
  "app/(mobile)/(protected)/arena/notifications/_components/notifications-list.tsx",
  "app/(mobile)/(protected)/arena/payments/_components/ai-pro-tab.tsx",
  "app/(public)/(website)/_components/club-evolution-map.tsx",
  "app/(public)/(website)/waitlist/page.tsx",
  "components/arena/payment-status-badge.tsx",
  "components/arena/radial-progress-icon.tsx",
  "components/tournament/tournament-live-match-bar.tsx",
];

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    return full.endsWith(".tsx") ? [full] : [];
  });
}

describe("unified loading system", () => {
  it("is the only place that draws a spinner", () => {
    const offenders = sources(SRC)
      .filter(file => !file.endsWith(path.join("ui", "loader.tsx")))
      .filter(file =>
        /animate-spin|Loader2|LoaderCircle|@\/components\/loading["']/.test(
          readFileSync(file, "utf8"),
        ),
      )
      .map(file => path.relative(SRC, file));

    expect(offenders).toEqual([]);
  });

  it("keeps pulsing blocks for live dots and decoration only", () => {
    const offenders = sources(SRC)
      .filter(file => /animate-pulse/.test(readFileSync(file, "utf8")))
      .map(file => path.relative(SRC, file))
      .filter(name => !DECORATIVE_PULSE.includes(name));

    expect(offenders).toEqual([]);
  });

  it("announces page and section waits, and hides skeleton blocks", () => {
    const render = (element: ReactElement) =>
      renderToStaticMarkup(
        createElement(NextIntlClientProvider, {
          locale: "pt",
          messages: { common: { loading: "A carregar" } },
          // biome-ignore lint/correctness/noChildrenProp: no JSX in .test.ts and the props type requires it.
          children: element,
        }),
      );

    expect(render(createElement(PageLoader))).toMatch(/^<output.*A carregar/);
    expect(render(createElement(LoadingStatus))).toMatch(
      /^<output.*A carregar/,
    );
    expect(renderToStaticMarkup(createElement(Skeleton))).toContain(
      'aria-hidden="true"',
    );
  });

  it("drops the pitch markings at the small size", () => {
    const small = renderToStaticMarkup(createElement(Loader));
    const large = renderToStaticMarkup(createElement(Loader, { size: "lg" }));

    expect(small).not.toContain("<line");
    expect(large).toContain("<line");
  });

  it("swaps the spin for a slow pulse when the user asks for reduced motion", () => {
    const html = renderToStaticMarkup(createElement(Loader));

    expect(html).toContain("motion-reduce:animate-[jb-pulse_");
    expect(html).not.toContain("motion-reduce:animate-none");
  });

  it("marks a loading button as busy and disabled", () => {
    const html = renderToStaticMarkup(
      createElement(Button, { loading: true }, "Guardar"),
    );

    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("disabled");
    expect(html).toContain('data-slot="loader"');
    expect(html).toContain("Guardar");
  });
});
