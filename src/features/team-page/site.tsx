"use client";
import { useMemo, useRef, useState } from "react";
import base from "./base.module.css";
import { Journal } from "./layouts/journal";
import { Matchday } from "./layouts/matchday";
import { Neighbourhood } from "./layouts/neighbourhood";
import type { PageData, View } from "./model";
import { SiteNavProvider } from "./nav";
import { themeVars, useSiteData } from "./site-data";

const layouts = {
  commercial: Matchday,
  recreational: Journal,
  community: Neighbourhood,
} as const;

/**
 * The public team site. On the public routes `view` comes from the URL; in the
 * editor preview the pages are switched locally so nothing leaves the editor.
 */
export function TeamSite({
  name,
  page,
  slug = "",
  view = "home",
  preview = false,
  previewView,
  onPreviewView,
}: {
  name: string;
  page: PageData;
  slug?: string;
  view?: View;
  preview?: boolean;
  previewView?: View;
  onPreviewView?: (view: View) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [local, setLocal] = useState<View>("home");
  const site = useSiteData(name, page);
  const wanted = preview ? (previewView ?? local) : view;
  // A page that the team turned off falls back to the landing page.
  const current: View =
    (wanted === "roster" && !site.hasRoster) ||
    (wanted === "calendar" && !site.hasAgenda)
      ? "home"
      : wanted;
  const nav = useMemo(
    () => ({
      preview,
      slug,
      view: current,
      root,
      go: (next: View) => {
        (onPreviewView ?? setLocal)(next);
        root.current?.scrollIntoView({ block: "start", behavior: "instant" });
      },
    }),
    [preview, slug, current, onPreviewView],
  );
  const Layout = layouts[page.theme];
  return (
    <SiteNavProvider value={nav}>
      <div
        ref={root}
        className={base.scope}
        data-preview={preview}
        data-theme={page.theme}
        style={themeVars(page)}
      >
        <Layout site={site} view={current} />
      </div>
    </SiteNavProvider>
  );
}
