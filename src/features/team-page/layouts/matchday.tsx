"use client";
import { ArrowUpRight, Instagram } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Appeal,
  BlockBody,
  Contact,
  NextGame,
  PageTabs,
  SubPage,
} from "../blocks";
import { icons } from "../icons";
import { Crest, PageLink, ShareButton } from "../nav";
import { Shirt } from "../shirt";
import type { Site } from "../site-data";
import { SponsorRail } from "../sponsor-rail";
import { useBlockTitle } from "../use-block-title";
import m from "./matchday.module.css";

export function Matchday({ site, view }: { site: Site; view: string }) {
  const t = useTranslations("teamPage");
  const title = useBlockTitle();
  const { p, name } = site;
  const colors = p.colors[p.theme];
  const hero = view === "home";
  return (
    <div className={m.root} data-theme="commercial">
      <header className={m.bar}>
        <PageLink
          to="home"
          className={m.brand}
          aria-current={hero ? "page" : undefined}
        >
          <Crest p={p} name={name} className={m.crest} />
          <b>{name}</b>
        </PageLink>
        <nav aria-label={t("sections")} className={m.nav}>
          <PageLink
            to="home"
            className={m.tab}
            aria-current={hero ? "page" : undefined}
          >
            {t("home")}
          </PageLink>
          <PageTabs site={site} className={m.tab} />
        </nav>
        <div className={m.tools}>
          {p.instagram && (
            <a
              className="press"
              aria-label={t("instagram")}
              href={p.instagram}
              rel="noreferrer"
              target="_blank"
            >
              <Instagram size={19} />
            </a>
          )}
          <ShareButton className={m.share} />
        </div>
      </header>
      {hero ? (
        <>
          <section className={m.hero}>
            <div className={m.heroText}>
              <h1 tabIndex={-1}>{name}</h1>
              {p.bio && <p>{p.bio}</p>}
              <div className={m.actions}>
                <Contact site={site} action="join" className={m.primary} />
                {site.hasAgenda && (
                  <PageLink to="calendar" className={m.ghost}>
                    {t("calendar")}
                  </PageLink>
                )}
              </div>
            </div>
            <div className={m.kit}>
              <Shirt page={p} colors={colors} />
            </div>
          </section>
          <section className={m.board} aria-label={t("next")}>
            {site.hasAgenda && <NextGame site={site} />}
            {site.last && (
              <div data-block="last">
                <h2>{t("last")}</h2>
                <b>{site.last.label}</b>
                <strong>{site.last.detail}</strong>
              </div>
            )}
            {p.support ? (
              <Appeal site={site} />
            ) : (
              <Contact site={site} action="join" className={m.primary} />
            )}
          </section>
          {site.sponsors.length > 0 && <SponsorRail sponsors={site.sponsors} />}
          <div className={m.blocks}>
            {site.blocks.map(kind => {
              const Icon = icons[kind];
              return (
                <section
                  key={kind}
                  id={`block-${kind}`}
                  className={m.block}
                  data-kind={kind}
                  aria-labelledby={`h-${kind}`}
                >
                  <h2 id={`h-${kind}`}>
                    <Icon aria-hidden size={26} />
                    {title(kind)}
                  </h2>
                  <BlockBody kind={kind} site={site} />
                </section>
              );
            })}
          </div>
          {!site.blocks.length && !p.bio && !p.photo && (
            <p className={m.preparing}>{t("preparing")}</p>
          )}
        </>
      ) : (
        <div className={m.page}>
          <PageLink to="home" className={m.back}>
            <ArrowUpRight size={16} style={{ rotate: "225deg" }} aria-hidden />
            {name}
          </PageLink>
          <SubPage
            site={site}
            kind={view === "roster" ? "roster" : "calendar"}
            heading={(text, count) => (
              <h1 id="team-view-title" tabIndex={-1}>
                {text}
                {count ? <small>{count}</small> : null}
              </h1>
            )}
          />
        </div>
      )}
      <footer className={m.foot}>
        <Crest p={p} name={name} className={m.crest} />
        <b>{name}</b>
      </footer>
    </div>
  );
}
