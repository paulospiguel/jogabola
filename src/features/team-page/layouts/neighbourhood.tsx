"use client";
import { CalendarDays, House, Instagram, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { Appeal, BlockBody, Contact, NextGame, SubPage } from "../blocks";
import { icons } from "../icons";
import { Crest, PageLink, ShareButton } from "../nav";
import { Shirt } from "../shirt";
import type { Site } from "../site-data";
import { useBlockTitle } from "../use-block-title";
import n from "./neighbourhood.module.css";

export function Neighbourhood({ site, view }: { site: Site; view: string }) {
  const t = useTranslations("teamPage");
  const title = useBlockTitle();
  const { p, name } = site;
  const colors = p.colors[p.theme];
  const home = view === "home";
  const items = [
    { to: "home", label: t("home"), Icon: House, on: true },
    { to: "roster", label: t("roster"), Icon: Users, on: site.hasRoster },
    {
      to: "calendar",
      label: t("calendar"),
      Icon: CalendarDays,
      on: site.hasAgenda,
    },
  ] as const;
  const nav = items
    .filter(i => i.on)
    .map(({ to, label, Icon }) => (
      <PageLink
        key={to}
        to={to}
        aria-current={view === to ? "page" : undefined}
      >
        <Icon size={20} aria-hidden />
        <span>{label}</span>
      </PageLink>
    ));
  return (
    <div className={n.root} data-theme="community">
      <aside className={n.rail}>
        <PageLink to="home" className={n.identity}>
          <Crest p={p} name={name} className={n.crest} />
          <b>{name}</b>
        </PageLink>
        <nav aria-label={t("sections")} className={n.nav}>
          {nav}
        </nav>
        <div className={n.tools}>
          {p.instagram && (
            <a
              className="press"
              aria-label={t("instagram")}
              href={p.instagram}
              rel="noreferrer"
              target="_blank"
            >
              <Instagram size={19} />
              <span>{t("instagram")}</span>
            </a>
          )}
          <ShareButton className={n.share} />
        </div>
      </aside>
      <div className={n.stage}>
        {home ? (
          <div className={n.bento}>
            <section
              className={`${n.tile} ${n.hero}`}
              data-tone="photo"
              style={
                p.photo
                  ? {
                      color: "#ffffff",
                      backgroundImage: `linear-gradient(0deg, rgb(0 0 0 / .8), rgb(0 0 0 / .55) 60%, rgb(0 0 0 / .15)), url(${JSON.stringify(p.photo)})`,
                    }
                  : undefined
              }
            >
              {!p.photo && <div className={n.pitch} aria-hidden />}
              <Crest p={p} name={name} className={n.bigCrest} />
              <h1 tabIndex={-1}>{name}</h1>
              {p.bio && <p>{p.bio}</p>}
              <Contact site={site} action="join" className={n.cta} />
            </section>
            {site.hasAgenda && (
              <section className={`${n.tile} ${n.next}`} data-tone="pop">
                <NextGame site={site} />
              </section>
            )}
            <section
              className={`${n.tile} ${n.kit}`}
              data-tone="club"
              aria-label={t("shirt")}
            >
              <Shirt page={p} colors={colors} />
            </section>
            {p.support && (
              <section className={`${n.tile} ${n.appeal}`} data-tone="card">
                <Appeal site={site} />
              </section>
            )}
            {site.blocks.map(kind => {
              const Icon = icons[kind];
              return (
                <section
                  key={kind}
                  id={`block-${kind}`}
                  className={`${n.tile} ${n.block}`}
                  data-kind={kind}
                  aria-labelledby={`h-${kind}`}
                >
                  <h2 id={`h-${kind}`}>
                    <Icon aria-hidden size={22} />
                    {title(kind)}
                  </h2>
                  <BlockBody kind={kind} site={site} />
                </section>
              );
            })}
            {!site.blocks.length && !p.bio && !p.photo && (
              <p className={n.preparing}>{t("preparing")}</p>
            )}
          </div>
        ) : (
          <section className={`${n.tile} ${n.page}`} data-tone="card">
            <SubPage
              site={site}
              kind={view === "roster" ? "roster" : "calendar"}
              heading={(text, count) => (
                <header>
                  <h1 id="team-view-title" tabIndex={-1}>
                    {text}
                  </h1>
                  {count ? <span>{count}</span> : null}
                </header>
              )}
            />
          </section>
        )}
      </div>
      <nav aria-label={t("sections")} className={n.tabbar}>
        {nav}
      </nav>
    </div>
  );
}
