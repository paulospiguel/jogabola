"use client";

import { Check, Copy, ExternalLink, Globe, Lock, Share2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface PublicProfileShareCardProps {
  savedHandle: string | null;
  draftHandle: string;
  isPublic: boolean;
  playerName: string;
}

export function PublicProfileShareCard({
  savedHandle,
  draftHandle,
  isPublic,
  playerName,
}: PublicProfileShareCardProps) {
  const t = useTranslations("playerProfile.settings");
  const [copied, setCopied] = useState(false);

  const activeHandle = savedHandle ?? draftHandle;
  const path = `/players/${activeHandle}`;
  const canOpen = Boolean(savedHandle);

  const getFullUrl = () => {
    if (typeof window === "undefined") return path;
    return `${window.location.origin}${path}`;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getFullUrl());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable.
    }
  };

  const handleShare = async () => {
    const url = getFullUrl();
    try {
      if (navigator.share) {
        await navigator.share({ title: playerName, url });
        return;
      }
      await handleCopy();
    } catch {
      // Share cancelled.
    }
  };

  return (
    <section className="jb-card flex flex-col gap-3.5 border-arena-primary/25 bg-arena-surface/90 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="jb-kicker mb-0.5!">{t("shareCardTitle")}</p>
          <p className="truncate font-mono text-sm font-bold text-arena-text">
            {path}
          </p>
        </div>

        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider",
            isPublic
              ? "border-arena-success/35 bg-arena-success/15 text-arena-success"
              : "border-arena-border bg-arena-surface-el text-arena-text-sec",
          )}
        >
          {isPublic ? (
            <Globe className="size-3.5" aria-hidden="true" />
          ) : (
            <Lock className="size-3.5" aria-hidden="true" />
          )}
          {isPublic ? t("statusPublic") : t("statusPrivate")}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {canOpen ? (
          <Link
            href={path}
            target="_blank"
            rel="noopener noreferrer"
            className="press inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-arena-primary px-4 text-xs font-black text-arena-on-primary transition-colors hover:bg-arena-primary/90 sm:flex-none"
          >
            <ExternalLink className="size-3.5" aria-hidden="true" />
            {isPublic ? t("view") : t("previewPage")}
          </Link>
        ) : (
          <span className="text-xs text-arena-text-muted">
            {t("saveToEnableLink")}
          </span>
        )}

        {canOpen && (
          <>
            <button
              type="button"
              onClick={handleCopy}
              className="press inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-arena-border bg-arena-bg/70 px-3.5 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/45 hover:text-arena-primary"
            >
              {copied ? (
                <Check
                  className="size-3.5 text-arena-primary"
                  aria-hidden="true"
                />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              {copied ? t("linkCopied") : t("copyLink")}
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="press inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-arena-border bg-arena-bg/70 px-3.5 text-xs font-bold text-arena-text transition-colors hover:border-arena-primary/45 hover:text-arena-primary"
            >
              <Share2 className="size-3.5" aria-hidden="true" />
              {t("shareLink")}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
