"use client";
import { Monitor, Smartphone } from "lucide-react";
import {
  type AbstractIntlMessages,
  NextIntlClientProvider,
  useLocale,
  useTranslations,
} from "next-intl";
import { type RefObject, useState } from "react";
import styles from "./editor.module.css";
import type { EditorTeam } from "./editor-header";
import type { PageData, View } from "./model";
import { TeamSite } from "./site";

export function Preview({
  team,
  page,
  messages,
  view,
  setView,
  showPage,
  frame,
  hidden,
}: {
  team: EditorTeam;
  page: PageData;
  messages: Record<string, AbstractIntlMessages>;
  view: View;
  setView: (view: View) => void;
  showPage: (view: View) => void;
  frame: RefObject<HTMLDivElement | null>;
  /** On small screens the preview takes turns with the form. */
  hidden: boolean;
}) {
  const t = useTranslations("teamPage");
  const userLocale = useLocale();
  const [phone, setPhone] = useState<boolean | null>(null);
  const language = page.language ?? "auto";
  const pageLocale = language === "auto" ? userLocale : language;
  const pages = [
    ["home", true],
    ["roster", page.sections.includes("roster")],
    ["calendar", page.sections.includes("agenda")],
  ] as const;
  return (
    <div
      className={`min-w-0 lg:sticky lg:top-20 ${hidden ? "max-lg:hidden" : ""}`}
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
                page={page}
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
  );
}
