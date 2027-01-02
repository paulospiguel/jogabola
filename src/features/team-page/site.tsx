"use client";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import Link from "next/link";
import { useLocale, useNow, useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { useAnalytics } from "@/providers/analytics";
import { ink, localDate, type PageData, publicData, readable } from "./model";
import { Crest, Navigation, useSection } from "./navigation";
import { dateParts, entries } from "./presentation";
import { HomeSections, SectionView } from "./section-view";
import { Shirt } from "./shirt";
import styles from "./site.module.css";
import { SponsorRail } from "./sponsor-rail";

export function TeamSite({
  name,
  page,
  preview = false,
}: {
  name: string;
  page: PageData;
  preview?: boolean;
}) {
  const t = useTranslations("teamPage");
  const growth = useTranslations("growth");
  const { logEvent } = useAnalytics();
  const locale = useLocale();
  const p = publicData(page);
  const { root, current, open } = useSection(p.sections, preview);
  const { theme, partners } = p;
  const colors = p.colors[theme];
  const [a, b, c] = colors;
  const community = theme === "community";
  const commercial = theme === "commercial";
  const agenda = p.agenda
    .filter(g => g.title && g.date)
    .sort((x, y) => x.date.localeCompare(y.date));
  const now = localDate(useNow({ updateInterval: 60000 }));
  const upcoming = agenda.find(g => g.date >= now);
  const date = upcoming ? dateParts(upcoming.date, locale) : null;
  const last = entries(p.history)[0];
  const contact = (action: "join" | "propose") =>
    p.email && (
      <a
        className={`btn-press ${styles.action}`}
        href={`mailto:${p.email}?subject=${encodeURIComponent(`${t(action)} · ${name}${action === "propose" ? ` · ${p.campaign}` : ""}`)}`}
        onClick={() => {
          if (!preview && action === "join")
            logEvent("growth_cta_clicked", undefined, {
              origin: "team_page",
              action: "ask_to_play",
            });
        }}
      >
        {action === "join" ? growth("askToPlay") : t(action)}
      </a>
    );
  const game =
    upcoming && date ? (
      <div className={styles.game}>
        <h2>
          <CalendarDays size={18} />
          {t("next")}
        </h2>
        <strong>
          <time dateTime={upcoming.date} title={date.full}>
            {date.day} {date.month} / {date.hour}
          </time>
        </strong>
        <b>{upcoming.title}</b>
        <span>{upcoming.place}</span>
      </div>
    ) : community && p.sections.includes("agenda") ? (
      <div className={styles.game}>
        <h2>
          <CalendarDays size={18} />
          {t("next")}
        </h2>
        <strong>{t("pending")}</strong>
        <button className="press" onClick={() => open("agenda")}>
          {t("agenda")}
          <ArrowUpRight size={17} />
        </button>
      </div>
    ) : null;
  const appeal = p.support && (
    <div
      className={styles.appeal}
      data-free={!partners.some(s => s.position === "left") && !p.goal}
    >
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
      <p>{p.benefit}</p>
      {contact("propose")}
      {commercial && p.sections.includes("partners") && (
        <button className="press" onClick={() => open("partners")}>
          {t("all")}
          <ArrowUpRight size={16} />
        </button>
      )}
    </div>
  );
  const shirt = <Shirt page={p} colors={colors} />;
  const sponsors = partners.filter(s => s.name);
  const featured = sponsors.find(s => s.position === "chest") ?? sponsors[0];
  const photo = p.photo ? <img src={p.photo} alt={name} /> : null;
  return (
    <div
      className={styles.scope}
      data-preview={preview}
      ref={root}
      tabIndex={-1}
      style={
        {
          "--club": a,
          "--title": readable(a, b),
          "--paper": b,
          "--highlight": c,
          "--onClub": ink(a),
          "--onPaper": ink(b),
          "--onHighlight": readable(a, c),
          "--bar": readable(c, community ? a : b, 3),
        } as CSSProperties
      }
    >
      <div className={styles[theme]}>
        <Navigation
          key={`nav-${current}`}
          {...{ p, name, preview, current, open }}
        />
        {current !== "overview" ? (
          <SectionView
            key={current}
            kind={current}
            p={p}
            name={name}
            now={now}
            home={() => open("overview")}
          />
        ) : (
          <>
            <div className={styles.hero}>
              <div className={styles.intro}>
                {community &&
                  (photo || (
                    <div className={styles.pitch} aria-hidden>
                      <Crest p={p} name={name} />
                    </div>
                  ))}
                <h1 tabIndex={-1}>{name}</h1>
                {p.bio && <p>{p.bio}</p>}
                {theme === "recreational" && p.photo && photo}
                {!community && contact("join")}
                {commercial && last && (
                  <button
                    className={`press ${styles.last}`}
                    onClick={() => open("history")}
                  >
                    <span>{t("last")}</span>
                    <b>
                      {last.label} {last.detail}
                    </b>
                  </button>
                )}
                {commercial && game}
              </div>
              {!community && shirt}
              <div className={styles.ticket}>
                {!commercial && game}
                {community ? contact("join") : appeal}
              </div>
            </div>
            {commercial && featured ? (
              <div className={`${styles.band} ${styles.featured}`}>
                <div>
                  {featured.logo ? (
                    <img alt={featured.name} src={featured.logo} />
                  ) : (
                    <strong>{featured.name}</strong>
                  )}
                  <span>{featured.role || t(featured.position)}</span>
                </div>
                {featured.offer && <b>{featured.offer}</b>}
                {featured.url && featured.offer ? (
                  <a
                    className={`press ${styles.action}`}
                    target="_blank"
                    rel="noreferrer"
                    href={featured.url}
                  >
                    {t("seeOffer")}
                    <ArrowUpRight size={16} />
                  </a>
                ) : (
                  <button
                    className={`press ${styles.action}`}
                    onClick={() => open("partners")}
                  >
                    {t("all")}
                    <ArrowUpRight size={16} />
                  </button>
                )}
              </div>
            ) : community ? (
              <div className={styles.band}>
                {shirt}
                {appeal}
              </div>
            ) : null}
            {sponsors.length > 0 && (
              <SponsorRail
                sponsors={sponsors}
                onView={() => open("partners")}
              />
            )}
            <HomeSections p={p} name={name} />
          </>
        )}
      </div>
      {!preview && (
        <div className={styles.band}>
          <Link
            className={`press ${styles.action}`}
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
      )}
    </div>
  );
}
