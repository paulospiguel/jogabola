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
import o from "./orbit.module.css";

const utc = (v: string) =>
  Date.UTC(
    +v.slice(0, 4),
    +v.slice(5, 7) - 1,
    +v.slice(8, 10),
    +v.slice(11, 13),
    +v.slice(14, 16),
  );

export function Orbit({ site, view }: { site: Site; view: string }) {
  const t = useTranslations("teamPage");
  const title = useBlockTitle();
  const { p, name, next, nextParts: d } = site;
  const colors = p.colors[p.theme];
  const home = view === "home";
  const left = next ? Math.max(0, utc(next.date) - utc(site.now)) : 0;
  return (
    <div className={o.root} data-theme="recreational">
      <header className={o.dock}>
        <PageLink to="home" className={o.brand}>
          <Crest p={p} name={name} className={o.crest} />
          <b>{name}</b>
        </PageLink>
        <nav aria-label={t("sections")} className={o.nav}>
          <PageLink to="home" aria-current={home ? "page" : undefined}>
            {t("home")}
          </PageLink>
          <PageTabs site={site} />
        </nav>
        <div className={o.tools}>
          {p.instagram && (
            <a
              className="press"
              aria-label={t("instagram")}
              href={p.instagram}
              rel="noreferrer"
              target="_blank"
            >
              <Instagram size={18} />
            </a>
          )}
          <ShareButton className={o.share} />
        </div>
      </header>
      {home ? (
        <>
          <section className={o.hero}>
            {site.hasAgenda && (
              <p className={o.chip}>
                <i aria-hidden />
                {next && d
                  ? `${t("next")} · ${d.day} ${d.month} · ${d.hour}`
                  : t("pending")}
              </p>
            )}
            <h1 tabIndex={-1}>{name}</h1>
            {p.bio && <p className={o.bio}>{p.bio}</p>}
            <div className={o.actions}>
              <Contact site={site} action="join" className={o.primary} />
              {site.hasAgenda && (
                <PageLink to="calendar" className={o.ghost}>
                  {t("calendar")}
                </PageLink>
              )}
            </div>
            <div className={o.stage} aria-hidden={false}>
              <span className={o.ring} aria-hidden />
              <span className={o.ring} aria-hidden />
              <span className={o.ring} aria-hidden />
              <Crest p={p} name={name} className={o.heroCrest} />
            </div>
          </section>
          {(site.hasAgenda || p.support) && (
            <section className={o.deck} aria-label={t("next")}>
              {site.hasAgenda && (
                <div className={o.panel} data-wide>
                  <div data-block="next">
                    <h2>{t("next")}</h2>
                    {next && d ? (
                      <>
                        <time dateTime={next.date} title={d.full}>
                          <strong>{d.day}</strong>
                          <span>{d.month}</span>
                          <em>{d.hour}</em>
                        </time>
                        <b>{next.title}</b>
                        {next.place && (
                          <span data-part="place">{next.place}</span>
                        )}
                        <div
                          className={o.count}
                          role="timer"
                          aria-label={t("next")}
                        >
                          {(
                            [
                              ["days", Math.floor(left / 864e5)],
                              ["hours", Math.floor((left % 864e5) / 36e5)],
                              ["minutes", Math.floor((left % 36e5) / 6e4)],
                            ] as const
                          ).map(([unit, value]) => (
                            <div key={unit}>
                              <strong>{String(value).padStart(2, "0")}</strong>
                              <span>{t(unit)}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <strong data-part="pending">{t("pending")}</strong>
                    )}
                  </div>
                </div>
              )}
              {p.support && (
                <div className={o.panel}>
                  <Appeal site={site} />
                </div>
              )}
            </section>
          )}
          <div className={o.blocks}>
            {site.blocks.map(kind => (
              <section
                key={kind}
                id={`block-${kind}`}
                className={o.panel}
                data-kind={kind}
                aria-labelledby={`h-${kind}`}
              >
                <h2 id={`h-${kind}`} className={o.label}>
                  {title(kind)}
                </h2>
                <BlockBody kind={kind} site={site} />
              </section>
            ))}
            <section className={`${o.panel} ${o.gear}`} aria-labelledby="h-kit">
              <h2 id="h-kit" className={o.label}>
                {t("shirt")}
              </h2>
              <div className={o.kit}>
                <Shirt page={p} colors={colors} />
              </div>
            </section>
          </div>
          {!site.blocks.length && !p.bio && !p.photo && (
            <p className={o.preparing}>{t("preparing")}</p>
          )}
        </>
      ) : (
        <div className={o.page}>
          <SubPage
            site={site}
            kind={view === "roster" ? "roster" : "calendar"}
            heading={(text, count) => (
              <header>
                <h1 id="team-view-title" tabIndex={-1}>
                  {text}
                </h1>
                {count && <span>{count}</span>}
              </header>
            )}
          />
        </div>
      )}
      <footer className={o.foot}>
        <span aria-hidden />
        <b>{name}</b>
      </footer>
    </div>
  );
}
