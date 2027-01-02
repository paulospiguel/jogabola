"use client";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { useAnalytics } from "@/providers/analytics";
import base from "./base.module.css";
import { Matchday } from "./layouts/matchday";
import { Neighbourhood } from "./layouts/neighbourhood";
import { Orbit } from "./layouts/orbit";
import type { PageData, View } from "./model";
import { SiteNavProvider } from "./nav-context";
import { themeVars, useSiteData } from "./site-data";

const layouts = {
  commercial: Matchday,
  recreational: Orbit,
  community: Neighbourhood,
} as const;

function CreateTeamBand() {
  const growth = useTranslations("growth");
  const { logEvent } = useAnalytics();
  return (
    <div className={base.band}>
      <Link
        className="press"
        href="/auth?next=%2Fonboarding%3Fintent%3Dteam"
        onClick={() =>
          logEvent("growth_cta_clicked", undefined, {
            origin: "team_page",
            action: "create_team",
          })
        }
      >
        {growth("createTeam")}
        <ArrowUpRight size={16} aria-hidden />
      </Link>
    </div>
  );
}

/**
 * The public team site. On the public routes `view` comes from the URL; in the
 * editor preview the pages are switched locally so nothing leaves the editor.
 */
export function TeamSite({
  name,
  page,
  slug = "",
  view = "home",
  now,
  preview = false,
  previewView,
  onPreviewView,
}: {
  name: string;
  page: PageData;
  slug?: string;
  view?: View;
  /** Server time in ms; keeps the first client render equal to the server's. */
  now?: number;
  preview?: boolean;
  previewView?: View;
  onPreviewView?: (view: View) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [local, setLocal] = useState<View>("home");
  const site = useSiteData(name, page, now);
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
      go: (next: View) => (onPreviewView ?? setLocal)(next),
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
        {!preview && <CreateTeamBand />}
      </div>
    </SiteNavProvider>
  );
}
