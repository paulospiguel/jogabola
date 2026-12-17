"use client";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  Goal,
  Handshake,
  History,
  Images,
  MapPin,
  Search,
  Trophy,
  Users,
  X,
  ZoomIn,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import type { PageData } from "./model";
import {
  dateParts,
  entries,
  homeSections,
  initials,
  leaderboard,
  type Section,
  type TextSection,
} from "./presentation";
import s from "./section-view.module.css";

const icons = {
  agenda: CalendarDays,
  history: History,
  stats: ChartColumn,
  gallery: Images,
  roster: Users,
  scorers: Goal,
  trophies: Trophy,
  partners: Handshake,
};

function Gallery({ photos, name }: { photos: string[]; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const t = useTranslations("teamPage");
  const title = (i: number) => t("photoOf", { name, index: i + 1 });
  function step(delta: number) {
    setIndex(i => (i + delta + photos.length) % photos.length);
  }
  return (
    <>
      <div className={s.gallery}>
        {photos.map((src, i) => (
          <button
            type="button"
            className="press"
            key={`${i}-${src.length}`}
            onClick={() => {
              setIndex(i);
              dialog.current?.showModal();
            }}
          >
            <img loading="lazy" decoding="async" src={src} alt={title(i)} />
            <ZoomIn aria-hidden />
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className={s.viewer}
        aria-label={t("gallery")}
        onKeyDown={e => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        <button
          type="button"
          className="press"
          aria-label={t("close")}
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <img src={photos[index]} alt={title(index)} />
        {photos.length > 1 && (
          <div>
            <button
              type="button"
              className="press"
              aria-label={t("prevPhoto")}
              onClick={() => step(-1)}
            >
              <ChevronLeft />
            </button>
            <span aria-live="polite">
              {index + 1} / {photos.length}
            </span>
            <button
              type="button"
              className="press"
              aria-label={t("nextPhoto")}
              onClick={() => step(1)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}

function TextRows({ kind, value }: { kind: TextSection; value: string }) {
  const t = useTranslations("teamPage");
  const [query, search] = useState("");
  const rows = kind === "scorers" ? leaderboard(value) : entries(value);
  const list =
    kind === "roster"
      ? rows.filter(r =>
          `${r.label} ${r.detail}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
        )
      : rows;
  if (kind === "stats")
    return (
      <dl className={s.figures}>
        {rows.map(row => (
          <div key={row.id}>
            <dt>{row.label}</dt>
            {row.detail && <dd>{row.detail}</dd>}
          </div>
        ))}
      </dl>
    );
  return (
    <>
      {kind === "roster" && (
        <label className={s.search}>
          <Search size={18} />
          <input
            type="search"
            aria-label={t("findPlayer")}
            placeholder={t("findPlayer")}
            value={query}
            onChange={e => search(e.target.value)}
          />
        </label>
      )}
      {list.length === 0 && <output>{t("noPlayer")}</output>}
      <ol className={s[kind]}>
        {list.map(row => (
          <li key={row.id}>
            {kind === "roster" && (
              <span aria-hidden>{initials(row.label)}</span>
            )}
            {kind === "trophies" && <Trophy aria-hidden />}
            {kind === "scorers" &&
              "rank" in row &&
              typeof row.rank === "number" && <span>{row.rank}</span>}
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
    </>
  );
}
export function HomeSections({ p, name }: { p: PageData; name: string }) {
  const t = useTranslations("teamPage");
  const items = homeSections(p);
  if (!items.length) return null;
  return (
    <div className={`${s.panel} ${s.home}`}>
      {items.map(kind => {
        const Icon = icons[kind];
        return (
          <section key={kind} data-kind={kind}>
            <h2>
              <Icon aria-hidden size={24} />
              {t(kind)}
            </h2>
            {kind === "gallery" ? (
              <Gallery photos={p.gallery} name={name} />
            ) : (
              <TextRows kind={kind} value={p[kind]} />
            )}
          </section>
        );
      })}
    </div>
  );
}

export function SectionView({
  kind,
  p,
  name,
  now,
  home,
}: {
  kind: Section;
  p: PageData;
  name: string;
  now: string;
  home: () => void;
}) {
  const t = useTranslations("teamPage");
  const locale = useLocale();
  const Icon = icons[kind];
  const games = p.agenda
    .filter(g => g.date && g.title)
    .sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = games.filter(g => g.date >= now);
  const past = games.filter(g => g.date < now).reverse();
  const sponsors = p.partners.filter(item => item.name);
  const empty =
    kind === "agenda"
      ? !games.length
      : kind === "gallery"
        ? !p.gallery.length
        : kind === "partners"
          ? !sponsors.length
          : !p[kind].trim();
  return (
    <section className={s.panel} aria-labelledby="team-view-title">
      <button className="press" onClick={home}>
        <ArrowLeft size={17} />
        {name}
      </button>
      <h1 tabIndex={-1} id="team-view-title">
        {t(kind)}
      </h1>
      {empty ? (
        <div className={s.empty}>
          <Icon size={34} aria-hidden />
          <p>{t("emptySection", { section: t(kind) })}</p>
          <button className="press" onClick={home}>
            {t("overview")}
          </button>
        </div>
      ) : kind === "gallery" ? (
        <Gallery photos={p.gallery} name={name} />
      ) : kind === "agenda" ? (
        (
          [
            ["coming", upcoming],
            ["past", past],
          ] as const
        ).map(
          ([label, group]) =>
            group.length > 0 && (
              <div key={label} className={s.calendar}>
                <h2>{t(label)}</h2>
                {group.map((g, i) => {
                  const d = dateParts(g.date, locale);
                  return (
                    <article key={`${g.date}-${i}`}>
                      <time dateTime={g.date}>
                        <strong>{d.day}</strong>
                        {d.month}
                      </time>
                      <div>
                        <span>{d.full}</span>
                        <h3>{g.title}</h3>
                        {g.place && (
                          <p>
                            <MapPin size={16} />
                            {g.place}
                          </p>
                        )}
                      </div>
                      <b>{d.hour}</b>
                    </article>
                  );
                })}
              </div>
            ),
        )
      ) : kind === "partners" ? (
        <div className={s.directory}>
          {sponsors.map((item, i) => (
            <article key={`${item.name}-${i}`}>
              {item.logo ? (
                <img loading="lazy" src={item.logo} alt="" />
              ) : (
                <span aria-hidden>{initials(item.name)}</span>
              )}
              <div>
                <h2>{item.name}</h2>
                <p>{item.role || t(item.position)}</p>
                {item.offer && <b>{item.offer}</b>}
              </div>
              {item.url && (
                <a
                  href={item.url}
                  className="press"
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("visit")}
                  <ArrowUpRight size={17} />
                </a>
              )}
            </article>
          ))}
        </div>
      ) : (
        <TextRows kind={kind} value={p[kind]} />
      )}
    </section>
  );
}
