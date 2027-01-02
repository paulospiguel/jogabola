"use client";
import { ImageIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ArenaSelect } from "@/components/arena/form-field";
import { Loader } from "@/components/ui/loader";
import styles from "./editor.module.css";
import { Media, resize } from "./media";
import { languages, type PageData } from "./model";
import type { PageEditor } from "./use-page-editor";

export function TeamPanel({
  editor,
  logo,
}: {
  editor: PageEditor;
  /** The team's own logo, offered as a shortcut. */
  logo: string | null;
}) {
  const t = useTranslations("teamPage");
  const localeName = useTranslations("locales");
  const [tool, setTool] = useState(false);
  const { p, update, notify } = editor;
  return (
    <>
      <section className={styles.group}>
        <h2>
          <ImageIcon size={16} aria-hidden /> {t("identity")}
        </h2>
        <Media
          label={t("logo")}
          value={p.logo}
          onChange={next => update({ logo: next })}
        />
        {logo && (
          <button
            type="button"
            className={styles.link}
            disabled={tool}
            aria-busy={tool}
            onClick={async () => {
              setTool(true);
              try {
                update({
                  logo: await resize(
                    await (
                      await fetch(logo, {
                        credentials: "omit",
                      })
                    ).blob(),
                    320,
                  ),
                });
              } catch {
                notify(t("imageError"));
              } finally {
                setTool(false);
              }
            }}
          >
            {tool && <Loader />}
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
            value={p.language ?? "auto"}
            onValueChange={next =>
              update({ language: next as PageData["language"] })
            }
            options={languages.map(value => ({
              value,
              label: value === "auto" ? t("languageAuto") : localeName(value),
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
          <small className={styles.counter}>{p.bio.length}/450</small>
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
  );
}
