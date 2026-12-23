"use client";
import {
  ArrowLeft,
  ImageIcon,
  Monitor,
  Palette,
  Shirt,
  Smartphone,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Loader } from "@/components/ui/loader";
import { saveTeamPage } from "./actions";
import { Content, type EventOption, Sponsors } from "./content";
import styles from "./editor.module.css";
import { KitEditor } from "./kit-editor";
import { Media, resize, suggest } from "./media";
import {
  complete,
  type PageData,
  pageSchema,
  publicData,
  teamPagePath,
  themes,
} from "./model";
import { TeamSite } from "./site";
import { ThemeThumbnail } from "./theme-thumbnail";

interface Props {
  team: { id: number; name: string; slug: string; logo: string | null };
  initial: PageData;
  revision: number;
  published: boolean;
  events: EventOption[];
}
export function Editor({ team, initial, revision, published, events }: Props) {
  const t = useTranslations("teamPage");
  const [p, set] = useState(initial);
  const [rev, setRev] = useState(revision);
  const [live, setLive] = useState(published);
  const [phone, setPhone] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState("");
  const [pendingMode, setPendingMode] = useState<string>();
  const [tool, setTool] = useState<"suggest" | "reuse">();
  const update = (changes: Partial<PageData>) => {
    set(prev => ({ ...prev, ...changes }));
    notify("");
  };
  const palette = p.colors[p.theme];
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
              <p>{team.name}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {live && (
              <>
                <Link
                  className="press p-2 underline"
                  target="_blank"
                  href={teamPagePath(team.slug)}
                >
                  {t("view")}
                </Link>
                <button
                  className="press inline-flex items-center gap-2 p-2 text-arena-danger"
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
        <div className="grid min-w-0 grid-cols-1 items-start gap-5 wrap-anywhere lg:grid-cols-[minmax(300px,32%)_minmax(0,1fr)]">
          <fieldset
            disabled={busy}
            className={
              styles.controls +
              " min-w-0 rounded-2xl border border-arena-border bg-arena-surface p-4 text-arena-text"
            }
          >
            <h2 className="font-bold">{t("theme")}</h2>
            <div className="grid grid-cols-3 gap-2">
              {themes.map(theme => (
                <button
                  type="button"
                  className="press min-w-0"
                  key={theme}
                  aria-pressed={p.theme === theme}
                  onClick={() => update({ theme })}
                >
                  <ThemeThumbnail page={p} theme={theme} />
                  {t(theme)}
                </button>
              ))}
            </div>
            <h2 className="font-bold">{t("colors")}</h2>
            <div className="flex flex-wrap justify-between gap-1">
              {(["primary", "secondary", "accent"] as const).map((key, i) => (
                <label key={key}>
                  <input
                    type="color"
                    value={palette[i]}
                    onChange={e => {
                      const next = [...palette];
                      next[i] = e.target.value;
                      update({ colors: { ...p.colors, [p.theme]: next } });
                    }}
                  />
                  {t(key)}
                </label>
              ))}
            </div>
            <button
              className="press inline-flex items-center gap-2"
              disabled={!p.logo || Boolean(tool)}
              aria-busy={tool === "suggest"}
              onClick={async () => {
                setTool("suggest");
                try {
                  update({
                    colors: { ...p.colors, [p.theme]: await suggest(p.logo) },
                  });
                } catch {
                  notify(t("imageError"));
                } finally {
                  setTool(undefined);
                }
              }}
            >
              {tool === "suggest" ? <Loader /> : <Palette size={16} />}
              {t("suggest")}
            </button>
            <details>
              <summary className="press">
                <ImageIcon size={18} />
                {t("identity")}
              </summary>
              <Media
                label={t("logo")}
                value={p.logo}
                onChange={logo => update({ logo })}
              />
              {team.logo && (
                <button
                  className="press inline-flex items-center gap-2"
                  disabled={Boolean(tool)}
                  aria-busy={tool === "reuse"}
                  onClick={async () => {
                    if (!team.logo) return;
                    setTool("reuse");
                    try {
                      update({
                        logo: await resize(
                          await (
                            await fetch(team.logo, { credentials: "omit" })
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
              <label>
                {t("bio")}
                <textarea
                  rows={4}
                  placeholder={t("bioHint")}
                  maxLength={450}
                  value={p.bio}
                  onChange={e => update({ bio: e.target.value })}
                />
              </label>
              {(["instagram", "email"] as const).map(f => (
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
              <p>{t("emailHint")}</p>
            </details>
            <details>
              <summary className="press">
                <Shirt size={18} />
                {t("shirt")}
              </summary>
              <KitEditor page={publicData(p)} update={update} />
            </details>
            <Content p={p} update={update} events={events} />
            <Sponsors p={p} update={update} />
          </fieldset>
          <div className="min-w-0 lg:sticky lg:top-20">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">{t("preview")}</h2>
              <div className="flex rounded-xl border border-arena-border bg-arena-surface p-1">
                {[Monitor, Smartphone].map((Icon, i) => (
                  <button
                    key={i ? "phone" : "desktop"}
                    className="press rounded-lg p-2 aria-pressed:bg-arena-primary aria-pressed:text-arena-bg"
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
              className={`mx-auto max-h-[72dvh] overflow-auto rounded-2xl border border-arena-border ${phone ? "max-w-[390px]" : ""}`}
            >
              <div className={phone === false ? "min-w-[760px]" : ""}>
                <TeamSite name={team.name} page={p} preview />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
