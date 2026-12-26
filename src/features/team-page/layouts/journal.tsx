"use client";
import { Instagram } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Appeal,
  BlockBody,
  Contact,
  PageTabs,
  SubPage,
  useBlockTitle,
} from "../blocks";
import { Crest, PageLink, ShareButton } from "../nav";
import { Shirt } from "../shirt";
import type { Site } from "../site-data";
import j from "./journal.module.css";

const side = new Set(["agenda", "roster", "stats", "trophies", "partners"]);

export function Journal({ site, view }: { site: Site; view: string }) {
  const t = useTranslations("teamPage");
  const title = useBlockTitle();
  const { p, name, next, nextParts: d } = site;
  const colors = p.colors[p.theme];
  const home = view === "home";
  const section = (kind: (typeof site.blocks)[number]) => (
    <section
      key={kind}
      id={`block-${kind}`}
      className={j.block}
      data-kind={kind}
      aria-labelledby={`h-${kind}`}
    >
      <h2 id={`h-${kind}`}>{title(kind)}</h2>
      <BlockBody kind={kind} site={site} />
    </section>
  );
  return (
    <div className={j.root} data-theme="recreational">
      <header className={j.masthead}>
        <div className={j.strip}>
          <span>
            {next && d
              ? `${t("next")} · ${d.day} ${d.month} · ${d.hour}`
              : t("pending")}
          </span>
          <span className={j.tools}>
            {p.instagram && (
              <a
                className="press"
                aria-label={t("instagram")}
                href={p.instagram}
                rel="noreferrer"
                target="_blank"
              >
                <Instagram size={17} />
              </a>
            )}
            <ShareButton className={j.share} />
          </span>
        </div>
        <PageLink to="home" className={j.nameplate}>
          <Crest p={p} name={name} className={j.crest} />
          {home ? <h1 tabIndex={-1}>{name}</h1> : <b>{name}</b>}
        </PageLink>
        <nav aria-label={t("sections")} className={j.nav}>
          <PageLink to="home" aria-current={home ? "page" : undefined}>
            {t("home")}
          </PageLink>
          <PageTabs site={site} />
        </nav>
      </header>
      {home ? (
        <div className={j.grid}>
          <article className={j.lead}>
            {p.photo && (
              <figure>
                <img src={p.photo} alt={name} />
              </figure>
            )}
            {p.bio && <p className={j.story}>{p.bio}</p>}
            <Contact site={site} action="join" className={j.cta} />
          </article>
          <aside className={j.side} aria-label={t("overview")}>
            {site.hasAgenda && (
              <div className={j.next}>
                <span>{t("next")}</span>
                {next && d ? (
                  <>
                    <time dateTime={next.date}>
                      <strong>{d.day}</strong> {d.month} · {d.hour}
                    </time>
                    <b>{next.title}</b>
                    {next.place && <em>{next.place}</em>}
                  </>
                ) : (
                  <b>{t("pending")}</b>
                )}
              </div>
            )}
            <figure className={j.kit}>
              <Shirt page={p} colors={colors} />
            </figure>
            {p.support && <Appeal site={site} />}
            {site.blocks.filter(k => side.has(k)).map(section)}
          </aside>
          <div className={j.main}>
            {site.blocks.filter(k => !side.has(k)).map(section)}
          </div>
          {!site.blocks.length && !p.bio && !p.photo && (
            <p className={j.preparing}>{t("preparing")}</p>
          )}
        </div>
      ) : (
        <div className={j.page}>
          <SubPage
            site={site}
            kind={view === "roster" ? "roster" : "calendar"}
            heading={(text, count) => (
              <>
                <h1 id="team-view-title" tabIndex={-1}>
                  {text}
                </h1>
                {count && <p className={j.count}>{count}</p>}
              </>
            )}
          />
        </div>
      )}
      <footer className={j.foot}>
        <b>{name}</b>
      </footer>
    </div>
  );
}
