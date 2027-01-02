"use client";
import { Eye, Pencil } from "lucide-react";
import { type AbstractIntlMessages, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { type EventOption, SectionsPanel, SupportPanel } from "./content";
import styles from "./editor.module.css";
import { EditorHeader, type EditorTeam } from "./editor-header";
import { LookPanel } from "./editor-look";
import { Preview } from "./editor-preview";
import { TeamPanel } from "./editor-team";
import type { PageData, View } from "./model";
import { usePageEditor } from "./use-page-editor";

interface Props {
  team: EditorTeam;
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
  const editor = usePageEditor({
    teamId: team.id,
    initial,
    revision,
    published,
  });
  const { p, update, busy, message } = editor;
  const [tab, setTab] = useState<Tab>("look");
  const [mobile, setMobile] = useState<"edit" | "preview">("edit");
  const [view, setViewState] = useState<View>("home");
  const frame = useRef<HTMLDivElement>(null);
  const setView = (next: View) => {
    setViewState(next);
    frame.current?.scrollTo({ top: 0 });
  };
  const showPage = (next: View) => {
    setView(next);
    setMobile("preview");
  };
  return (
    <div className="jb-page">
      <div className="jb-page-inner pb-28">
        <EditorHeader editor={editor} team={team} />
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
              {tab === "look" && <LookPanel editor={editor} />}
              {tab === "team" && <TeamPanel editor={editor} logo={team.logo} />}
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
          <Preview
            team={team}
            page={p}
            messages={messages}
            view={view}
            setView={setView}
            showPage={showPage}
            frame={frame}
            hidden={mobile !== "preview"}
          />
        </div>
      </div>
    </div>
  );
}
