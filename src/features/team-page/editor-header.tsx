"use client";
import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Loader } from "@/components/ui/loader";
import styles from "./editor.module.css";
import { teamPagePath } from "./model";
import type { PageEditor } from "./use-page-editor";

export interface EditorTeam {
  id: number;
  name: string;
  slug: string;
  logo: string | null;
}

export function EditorHeader({
  editor,
  team,
}: {
  editor: PageEditor;
  team: EditorTeam;
}) {
  const t = useTranslations("teamPage");
  const { live, dirty, busy, pendingMode, persist } = editor;
  return (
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
  );
}
