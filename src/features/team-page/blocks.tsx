"use client";
import {
  ArrowUpRight,
  CalendarDays,
  ChartColumn,
  Goal,
  Handshake,
  History,
  Images,
  MapPin,
  Search,
  Trophy,
  Users,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useAnalytics } from "@/providers/analytics";
import { Gallery } from "./gallery";
import { PageLink, useSiteNav } from "./nav";
import {
  dateParts,
  entries,
  initials,
  type LandingKey,
  leaderboard,
} from "./presentation";
import type { Site } from "./site-data";

export const icons = {
  agenda: CalendarDays,
  roster: Users,
  history: History,
  stats: ChartColumn,
  gallery: Images,
  scorers: Goal,
  trophies: Trophy,
  partners: Handshake,
} as const;

export function Contact({
  site,
  action,
  className,
}: {
  site: Site;
  action: "join" | "propose";
  className?: string;
}) {
  const t = useTranslations("teamPage");
  const growth = useTranslations("growth");
  const { logEvent } = useAnalytics();
  const { preview } = useSiteNav();
  const { p, name } = site;
  if (!p.email) return null;
  const subject = `${t(action)} · ${name}${action === "propose" ? ` · ${p.campaign}` : ""}`;
  return (
    <a
      className={`btn-press ${className ?? ""}`}
      data-part="cta"
      href={`mailto:${p.email}?subject=${encodeURIComponent(subject)}`}
      onClick={() => {
        if (!preview && action === "join")
          logEvent("growth_cta_clicked", undefined, {
            origin: "team_page",
            action: "ask_to_play",
          });
      }}
    >
      {action === "join" ? growth("askToPlay") : t(action)}
      <ArrowUpRight size={17} aria-hidden />
    </a>
  );
}

export function Appeal({ site }: { site: Site }) {
  const t = useTranslations("teamPage");
  const { p } = site;
  if (!p.support) return null;
  return (
    <div data-block="appeal">
      <h2>{p.campaign || t("support")}</h2>
      {p.goal > 0 && (
        <>
          <progress
            aria-label={t("support")}
            value={Math.min(p.raised, p.goal)}
            max={p.goal}
          />
          <b>{t("progress", { raised: p.raised, goal: p.goal })}</b>
        </>
      )}
      {p.benefit && <p>{p.benefit}</p>}
      <Contact site={site} action="propose" />
    </div>
  );
}

export function NextGame({ site }: { site: Site }) {
  const t = useTranslations("teamPage");
  const { next, nextParts: d } = site;
  return (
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
            <span data-part="place">
              <MapPin size={15} aria-hidden />
              {next.place}
            </span>
          )}
        </>
      ) : (
        <strong data-part="pending">{t("pending")}</strong>
      )}
    </div>
  );
}

export function Fixtures({
  games,
  locale,
}: {
  games: Site["upcoming"];
  locale: string;
}) {
  return (
    <ol data-block="fixtures">
      {games.map((g, i) => {
        const d = dateParts(g.date, locale);
        return (
          <li key={`${g.date}-${i}`}>
            <time dateTime={g.date} title={d.full}>
              <strong>{d.day}</strong>
              <span>{d.month}</span>
            </time>
            <div>
              <b>{g.title}</b>
              {g.place && (
                <span data-part="place">
                  <MapPin size={14} aria-hidden />
                  {g.place}
                </span>
              )}
            </div>
            <em>{d.hour}</em>
          </li>
        );
      })}
    </ol>
  );
}

export function Players({
  rows,
  limit,
}: {
  rows: Site["players"];
  limit?: number;
}) {
  return (
    <ol data-block="roster">
      {(limit ? rows.slice(0, limit) : rows).map((row, i) => (
        <li key={row.id}>
          <span data-part="badge" aria-hidden>
            {initials(row.label)}
          </span>
          <b>{row.label}</b>
          {row.detail && <em>{row.detail}</em>}
          <i aria-hidden data-part="index">
            {String(i + 1).padStart(2, "0")}
          </i>
        </li>
      ))}
    </ol>
  );
}

export function RosterSearch({ site }: { site: Site }) {
  const t = useTranslations("teamPage");
  const [query, search] = useState("");
  const rows = site.players.filter(r =>
    `${r.label} ${r.detail}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <label data-part="search">
        <Search size={18} aria-hidden />
        <input
          type="search"
          aria-label={t("findPlayer")}
          placeholder={t("findPlayer")}
          value={query}
          onChange={e => search(e.target.value)}
        />
      </label>
      {rows.length === 0 && <output>{t("noPlayer")}</output>}
      <Players rows={rows} />
    </>
  );
}

export function Block({ kind, site }: { kind: LandingKey; site: Site }) {
  const t = useTranslations("teamPage");
  const { p } = site;
  if (kind === "gallery")
    return <Gallery photos={p.gallery} name={site.name} />;
  if (kind === "partners")
    return (
      <ul data-block="partners">
        {site.sponsors.map((item, i) => (
          <li key={`${item.name}-${i}`}>
            {item.logo ? (
              <img loading="lazy" src={item.logo} alt="" />
            ) : (
              <span aria-hidden data-part="badge">
                {initials(item.name)}
              </span>
            )}
            <div>
              <b>{item.name}</b>
              <span>{item.role || t(item.position)}</span>
              {item.offer && <em>{item.offer}</em>}
            </div>
            {item.url && (
              <a
                href={item.url}
                className="press"
                target="_blank"
                rel="noreferrer"
              >
                {t("visit")}
                <ArrowUpRight size={16} aria-hidden />
              </a>
            )}
          </li>
        ))}
      </ul>
    );
  const rows = kind === "scorers" ? leaderboard(p.scorers) : entries(p[kind]);
  if (kind === "stats")
    return (
      <dl data-block="stats">
        {rows.map(row => (
          <div key={row.id}>
            <dt>{row.label}</dt>
            {row.detail && <dd>{row.detail}</dd>}
          </div>
        ))}
      </dl>
    );
  return (
    <ol data-block={kind}>
      {rows.map(row => (
        <li key={row.id} data-rank={"rank" in row ? (row.rank ?? "") : ""}>
          {kind === "trophies" && <Trophy aria-hidden size={20} />}
          {"rank" in row && typeof row.rank === "number" && (
            <span data-part="rank">{row.rank}</span>
          )}
          <b>{row.label}</b>
          {row.detail && (
            <em>
              {kind === "scorers" && /^\d+$/.test(row.detail)
                ? t("goals", { count: Number(row.detail) })
                : row.detail}
            </em>
          )}
        </li>
      ))}
    </ol>
  );
}

export function PageTabs({
  site,
  className,
}: {
  site: Site;
  className?: string;
}) {
  const t = useTranslations("teamPage");
  return (
    <>
      {site.hasRoster && (
        <PageLink to="roster" className={className}>
          <Users size={17} aria-hidden />
          {t("roster")}
        </PageLink>
      )}
      {site.hasAgenda && (
        <PageLink to="calendar" className={className}>
          <CalendarDays size={17} aria-hidden />
          {t("calendar")}
        </PageLink>
      )}
    </>
  );
}

export function SubPage({
  site,
  kind,
  heading,
}: {
  site: Site;
  kind: "roster" | "calendar";
  heading: (title: string, count?: string) => React.ReactNode;
}) {
  const t = useTranslations("teamPage");
  const Icon = kind === "roster" ? Users : CalendarDays;
  const empty =
    kind === "roster"
      ? !site.players.length
      : !site.upcoming.length && !site.past.length;
  return (
    <section data-page={kind} aria-labelledby="team-view-title">
      {heading(
        t(kind),
        kind === "roster"
          ? t("playersCount", { count: site.players.length })
          : undefined,
      )}
      {empty ? (
        <div data-part="empty">
          <Icon size={34} aria-hidden />
          <p>{t("emptySection", { section: t(kind) })}</p>
          <PageLink to="home">{t("home")}</PageLink>
        </div>
      ) : kind === "roster" ? (
        <RosterSearch site={site} />
      ) : (
        (
          [
            ["coming", site.upcoming],
            ["past", site.past],
          ] as const
        ).map(
          ([label, group]) =>
            group.length > 0 && (
              <div key={label} data-part="group" data-group={label}>
                <h2>{t(label)}</h2>
                <Fixtures games={group} locale={site.locale} />
              </div>
            ),
        )
      )}
    </section>
  );
}

export type Kind = "agenda" | "roster" | LandingKey;
export function useBlockTitle() {
  const t = useTranslations("teamPage");
  return (kind: Kind) => (kind === "agenda" ? t("calendar") : t(kind));
}
/** The content of one landing block; agenda and roster are teasers for their own page. */
export function BlockBody({ kind, site }: { kind: Kind; site: Site }) {
  const t = useTranslations("teamPage");
  if (kind === "agenda")
    return (
      <>
        {site.upcoming.length > 0 ? (
          <Fixtures games={site.upcoming.slice(0, 3)} locale={site.locale} />
        ) : (
          <p data-part="pending">{t("noUpcoming")}</p>
        )}
        <PageLink to="calendar" className="press" data-part="more">
          {t("seeCalendar")}
          <ArrowUpRight size={16} aria-hidden />
        </PageLink>
      </>
    );
  if (kind === "roster")
    return (
      <>
        <Players rows={site.players} limit={8} />
        <PageLink to="roster" className="press" data-part="more">
          {t("seeRoster")}
          <ArrowUpRight size={16} aria-hidden />
        </PageLink>
      </>
    );
  return <Block kind={kind} site={site} />;
}
