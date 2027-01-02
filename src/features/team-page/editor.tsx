"use client";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Eye,
  ImageIcon,
  Monitor,
  Palette,
  Pencil,
  Shirt,
  Smartphone,
} from "lucide-react";
import Link from "next/link";
import {
  type AbstractIntlMessages,
  NextIntlClientProvider,
  useLocale,
  useTranslations,
} from "next-intl";
import { useRef, useState } from "react";
import { ArenaSelect } from "@/components/arena/form-field";
import { Loader } from "@/components/ui/loader";
import { saveTeamPage } from "./actions";
import { type EventOption, SectionsPanel, SupportPanel } from "./content";
import styles from "./editor.module.css";
import { KitEditor } from "./kit-editor";
import { Media, resize, suggest } from "./media";
import {
  complete,
  languages,
  type PageData,
  pageSchema,
  presets,
  publicData,
  teamPagePath,
  themes,
  type View,
} from "./model";
import { TeamSite } from "./site";
import { ThemeThumbnail } from "./theme-thumbnail";

interface Props {
  team: { id: number; name: string; slug: string; logo: string | null };
  initial: PageData;
  revision: number;
  published: boolean;
  events: EventOption[];
  /** Public page texts by language, for the preview. */
  messages: Record<string, AbstractIntlMessages>;
}
const tabs = ["look", "team", "content", "support"] as const;
type Tab = (typeof tabs)[number];

export function Editor({
  team,
  initial,
  revision,
  published,
  events,
  messages,
}: Props) {
  const t = useTranslations("teamPage");
  const localeName = useTranslations("locales");
  const userLocale = useLocale();
  const [p, set] = useState(initial);
  const [rev, setRev] = useState(revision);
  const [live, setLive] = useState(published);
  const [dirty, setDirty] = useState(false);
  const [phone, setPhone] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState("");
  const [pendingMode, setPendingMode] = useState<string>();
  const [tool, setTool] = useState<"suggest" | "reuse">();
  const [tab, setTab] = useState<Tab>("look");
  const [mobile, setMobile] = useState<"edit" | "preview">("edit");
  const [view, setViewState] = useState<View>("home");
  const frame = useRef<HTMLDivElement>(null);
  const setView = (next: View) => {
    setViewState(next);
    frame.current?.scrollTo({ top: 0 });
  };
  const update = (changes: Partial<PageData>) => {
    set(prev => ({ ...prev, ...changes }));
    setDirty(true);
    notify("");
  };
  const language = p.language ?? "auto";
  const pageLocale = language === "auto" ? userLocale : language;
  const palette = p.colors[p.theme];
  const same = (a: readonly string[], b: readonly string[]) =>
    a.every((c, i) => c.toLowerCase() === b[i].toLowerCase());
  const pages = [
    ["home", true],
    ["roster", p.sections.includes("roster")],
    ["calendar", p.sections.includes("agenda")],
  ] as const;
  async function persist(mode: "publish" | "save" | "withdraw") {
    if (mode !== "withdraw" && !pageSchema.safeParse(p).success)
      return notify(t(JSON.stringify(p).length >= 780000 ? "size" : "invalid"));
    if (mode === "publish" && !complete(p)) return notify(t("incomplete"));
    setBusy(true);
    setPendingMode(mode);
    try {
      const result = await saveTeamPage({
        teamId: team.id,
        mode,
        revision: rev,
        ...(mode === "withdraw" ? {} : { page: p }),
      });
      if (result.error) return notify(t(result.error));
      setRev(result.revision);
      if (mode !== "save") setLive(mode === "publish");
      if (mode !== "withdraw") setDirty(false);
      notify(
        t(
          mode === "save"
            ? "saved"
            : mode === "publish"
              ? "published"
              : "withdrawn",
        ),
      );
    } catch {
      notify(t("error"));
    } finally {
      setBusy(false);
    }
  }
  const showPage = (next: View) => {
    setView(next);
    setMobile("preview");
  };
  return (
    <div className="jb-page">
      <div className="jb-page-inner pb-28">
        <header className="jb-topbar flex-wrap">
          <div className="flex min-w-0 items-center gap-3 wrap-anywhere">
            <Link
              aria-label={t("return")}
              className="press grid size-11 shrink-0 place-items-center"
              href={`/arena/team?teamId=${team.id}`}
            >
              <ArrowLeft />
            </Link>
            <div>
              <h1 className="jb-title">{t("title")}</h1>
              <p className="flex flex-wrap items-center gap-2">
                {team.name}
                <span className={styles.status} data-live={live}>
                  {live ? t("statusLive") : t("statusDraft")}
                </span>
                {dirty && <span className={styles.status}>{t("unsaved")}</span>}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {live && (
              <>
                <Link
                  className="press inline-flex min-h-11 items-center gap-1.5 p-2 underline"
                  target="_blank"
                  href={teamPagePath(team.slug)}
                >
                  {t("view")}
                  <ExternalLink size={15} aria-hidden />
                </Link>
                <button
                  className="press inline-flex min-h-11 items-center gap-2 p-2 text-arena-danger"
                  disabled={busy}
                  aria-busy={busy && pendingMode === "withdraw"}
                  onClick={() => persist("withdraw")}
                >
                  {busy && pendingMode === "withdraw" && <Loader />}
                  {t("withdraw")}
                </button>
              </>
            )}
            {(["save", "publish"] as const).map(mode => (
              <button
                key={mode}
                disabled={busy}
                className={`btn-press min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-arena-border px-4 font-bold disabled:opacity-50 ${mode === "save" ? "bg-arena-surface" : "bg-arena-primary text-arena-on-primary"}`}
                aria-busy={busy && pendingMode === mode}
                onClick={() => persist(mode)}
              >
                {busy && pendingMode === mode && <Loader />}
                {t(mode)}
              </button>
            ))}
          </div>
        </header>
        <output className="mb-3 block font-semibold">
          {busy ? t("saving") : message}
        </output>
        <fieldset className={styles.modes} aria-label={t("mode")}>
          {(
            [
              ["edit", Pencil],
              ["preview", Eye],
            ] as const
          ).map(([mode, Icon]) => (
            <button
              key={mode}
              type="button"
              className="press"
              aria-pressed={mobile === mode}
              onClick={() => setMobile(mode)}
            >
              <Icon size={17} aria-hidden />
              {t(mode === "edit" ? "editMode" : "previewMode")}
            </button>
          ))}
        </fieldset>
        <div className="grid min-w-0 grid-cols-1 items-start gap-5 wrap-anywhere lg:grid-cols-[minmax(340px,34%)_minmax(0,1fr)]">
          <fieldset
            disabled={busy}
            className={`${styles.controls} ${styles.panel} ${mobile === "edit" ? "" : styles.offMobile} min-w-0 rounded-2xl border border-arena-border bg-arena-surface text-arena-text`}
          >
            <div
              className={styles.tabs}
              role="tablist"
              aria-label={t("settings")}
            >
              {tabs.map(key => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  id={`tab-${key}`}
                  aria-selected={tab === key}
                  aria-controls={`panel-${key}`}
                  onClick={() => {
                    setTab(key);
                    if (key === "look" || key === "team") setView("home");
                  }}
                >
                  {t(`tab_${key}`)}
                </button>
              ))}
            </div>
            <div
              role="tabpanel"
              id={`panel-${tab}`}
              aria-labelledby={`tab-${tab}`}
              className={styles.tabPanel}
            >
              {tab === "look" && (
                <>
                  <section className={styles.group}>
                    <h2>{t("theme")}</h2>
                    <div className={styles.themes}>
                      {themes.map(theme => (
                        <button
                          type="button"
                          className="press"
                          key={theme}
                          aria-pressed={p.theme === theme}
                          onClick={() => update({ theme })}
                        >
                          <ThemeThumbnail page={p} theme={theme} />
                          <span>
                            <b>
                              {t(theme)}
                              {p.theme === theme && (
                                <Check size={16} aria-hidden />
                              )}
                            </b>
                            <small>{t(`${theme}Hint`)}</small>
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                  <section className={styles.group}>
                    <h2>{t("colors")}</h2>
                    <div className={styles.presets}>
                      {presets[p.theme].map(preset => (
                        <button
                          type="button"
                          key={preset.key}
                          className="press"
                          aria-pressed={same(palette, preset.colors)}
                          aria-label={t(`presets.${preset.key}`)}
                          onClick={() =>
                            update({
                              colors: { ...p.colors, [p.theme]: preset.colors },
                            })
                          }
                        >
                          <span aria-hidden>
                            {preset.colors.map(c => (
                              <i key={c} style={{ background: c }} />
                            ))}
                          </span>
                          {t(`presets.${preset.key}`)}
                        </button>
                      ))}
                    </div>
                    <div className={styles.custom}>
                      {(["primary", "secondary", "accent"] as const).map(
                        (key, i) => (
                          <label key={key}>
                            <input
                              type="color"
                              value={palette[i]}
                              onChange={e => {
                                const next = [...palette];
                                next[i] = e.target.value;
                                update({
                                  colors: { ...p.colors, [p.theme]: next },
                                });
                              }}
                            />
                            {t(key)}
                          </label>
                        ),
                      )}
                    </div>
                    <button
                      type="button"
                      className={styles.link}
                      disabled={!p.logo || Boolean(tool)}
                      aria-busy={tool === "suggest"}
                      onClick={async () => {
                        setTool("suggest");
                        try {
                          update({
                            colors: {
                              ...p.colors,
                              [p.theme]: await suggest(p.logo),
                            },
                          });
                        } catch {
                          notify(t("imageError"));
                        } finally {
                          setTool(undefined);
                        }
                      }}
                    >
                      {tool === "suggest" ? (
                        <Loader />
                      ) : (
                        <Palette size={16} aria-hidden />
                      )}
                      {t("suggest")}
                    </button>
                  </section>
                  <details className={styles.fold}>
                    <summary className="press">
                      <Shirt size={18} aria-hidden />
                      {t("shirt")}
                    </summary>
                    <KitEditor page={publicData(p)} update={update} />
                  </details>
                </>
              )}
              {tab === "team" && (
                <>
                  <section className={styles.group}>
                    <h2>
                      <ImageIcon size={16} aria-hidden /> {t("identity")}
                    </h2>
                    <Media
                      label={t("logo")}
                      value={p.logo}
                      onChange={logo => update({ logo })}
                    />
                    {team.logo && (
                      <button
                        type="button"
                        className={styles.link}
                        disabled={Boolean(tool)}
                        aria-busy={tool === "reuse"}
                        onClick={async () => {
                          if (!team.logo) return;
                          setTool("reuse");
                          try {
                            update({
                              logo: await resize(
                                await (
                                  await fetch(team.logo, {
                                    credentials: "omit",
                                  })
                                ).blob(),
                                320,
                              ),
                            });
                          } catch {
                            notify(t("imageError"));
                          } finally {
                            setTool(undefined);
                          }
                        }}
                      >
                        {tool === "reuse" && <Loader />}
                        {t("reuse")}
                      </button>
                    )}
                    <Media
                      label={t("photo")}
                      value={p.photo}
                      width={1200}
                      onChange={photo => update({ photo })}
                    />
                  </section>
                  <section className={styles.group}>
                    <label>
                      {t("language")}
                      <ArenaSelect
                        aria-label={t("language")}
                        value={language}
                        onValueChange={next =>
                          update({ language: next as PageData["language"] })
                        }
                        options={languages.map(value => ({
                          value,
                          label:
                            value === "auto"
                              ? t("languageAuto")
                              : localeName(value),
                        }))}
                      />
                    </label>
                    <p className={styles.hint}>{t("languageHint")}</p>
                  </section>
                  <section className={styles.group}>
                    <label>
                      {t("bio")}
                      <textarea
                        rows={4}
                        placeholder={t("bioHint")}
                        maxLength={450}
                        value={p.bio}
                        onChange={e => update({ bio: e.target.value })}
                      />
                      <small className={styles.counter}>
                        {p.bio.length}/450
                      </small>
                    </label>
                    {(["email", "instagram"] as const).map(f => (
                      <label key={f}>
                        {t(f)}
                        <input
                          value={p[f]}
                          placeholder={t(
                            f === "email" ? "emailExample" : "instagramExample",
                          )}
                          type={f === "email" ? "email" : "url"}
                          onChange={e => update({ [f]: e.target.value })}
                        />
                      </label>
                    ))}
                    <p className={styles.hint}>{t("emailHint")}</p>
                  </section>
                </>
              )}
              {tab === "content" && (
                <SectionsPanel
                  p={p}
                  update={update}
                  events={events}
                  onSupport={() => setTab("support")}
                  onFocus={key =>
                    setView(
                      key === "agenda"
                        ? "calendar"
                        : key === "roster"
                          ? "roster"
                          : "home",
                    )
                  }
                />
              )}
              {tab === "support" && <SupportPanel p={p} update={update} />}
            </div>
          </fieldset>
          <div
            className={`min-w-0 lg:sticky lg:top-20 ${mobile === "preview" ? "" : "max-lg:hidden"}`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <fieldset className={styles.pages} aria-label={t("preview")}>
                {pages.map(([key, on]) => (
                  <button
                    key={key}
                    type="button"
                    className="press"
                    disabled={!on}
                    aria-pressed={view === key}
                    onClick={() => showPage(key)}
                  >
                    {t(key === "home" ? "home" : key)}
                  </button>
                ))}
              </fieldset>
              <div className="flex rounded-xl border border-arena-border bg-arena-surface p-1">
                {[Monitor, Smartphone].map((Icon, i) => (
                  <button
                    key={i ? "phone" : "desktop"}
                    className="press grid size-10 place-items-center rounded-lg aria-pressed:bg-arena-primary aria-pressed:text-arena-bg"
                    aria-label={t(i ? "phone" : "desktop")}
                    aria-pressed={phone === !!i}
                    onClick={() => setPhone(!!i)}
                  >
                    <Icon size={19} />
                  </button>
                ))}
              </div>
            </div>
            <div
              ref={frame}
              data-scroller
              className={`mx-auto max-h-[78dvh] overflow-auto rounded-2xl border border-arena-border ${phone ? "max-w-[390px]" : ""}`}
            >
              <div className={phone === false ? "min-w-[860px]" : ""}>
                <NextIntlClientProvider
                  locale={pageLocale}
                  messages={messages[pageLocale]}
                >
                  <div lang={pageLocale}>
                    <TeamSite
                      name={team.name}
                      page={p}
                      preview
                      slug={team.slug}
                      previewView={view}
                      onPreviewView={setView}
                    />
                  </div>
                </NextIntlClientProvider>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
