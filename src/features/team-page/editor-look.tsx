"use client";
import { Check, Palette, Shirt } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Loader } from "@/components/ui/loader";
import styles from "./editor.module.css";
import { KitEditor } from "./kit-editor";
import { suggest } from "./media";
import { presets, publicData, themes } from "./model";
import { ThemeThumbnail } from "./theme-thumbnail";
import type { PageEditor } from "./use-page-editor";

const same = (a: readonly string[], b: readonly string[]) =>
  a.every((c, i) => c.toLowerCase() === b[i].toLowerCase());

export function LookPanel({ editor }: { editor: PageEditor }) {
  const t = useTranslations("teamPage");
  const [tool, setTool] = useState(false);
  const { p, update, notify } = editor;
  const palette = p.colors[p.theme];
  return (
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
                  {p.theme === theme && <Check size={16} aria-hidden />}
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
          {(["primary", "secondary", "accent"] as const).map((key, i) => (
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
          ))}
        </div>
        <button
          type="button"
          className={styles.link}
          disabled={!p.logo || tool}
          aria-busy={tool}
          onClick={async () => {
            setTool(true);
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
              setTool(false);
            }
          }}
        >
          {tool ? <Loader /> : <Palette size={16} aria-hidden />}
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
  );
}
