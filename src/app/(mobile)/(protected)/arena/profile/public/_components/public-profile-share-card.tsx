"use client";
import { Check, Copy, ExternalLink, Eye, Share2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

interface Props {
  savedHandle: string;
  isPublic: boolean;
  playerName: string;
}

export function PublicProfileShareCard({
  savedHandle,
  isPublic,
  playerName,
}: Props) {
  const t = useTranslations("playerProfile.settings"),
    v = useTranslations("profileV5");
  const [status, setStatus] = useState<"copied" | "failed" | null>(null);
  const path = `/players/${savedHandle}`;
  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus(null), 2500);
    return () => clearTimeout(timer);
  }, [status]);
  async function send(share: boolean) {
    if (!isPublic) return;
    const url = window.location.origin + path;
    setStatus(null);
    try {
      if (share && navigator.share) {
        await navigator.share({ title: playerName, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setStatus("failed");
    }
  }
  return (
    <div className="pf-share">
      <div className={isPublic ? "pf-pair" : ""}>
        <Link
          className={isPublic ? "press pf-soft" : "press pf-button"}
          href={path}
          prefetch={false}
        >
          {isPublic ? <ExternalLink size={17} /> : <Eye size={18} />}{" "}
          {t(isPublic ? "view" : "previewPage")}
        </Link>
        {isPublic && (
          <button
            type="button"
            className="press pf-button"
            onClick={() => send(true)}
          >
            <Share2 size={17} />
            {t("shareLink")}
          </button>
        )}
      </div>
      <div className="pf-inline justify-between min-h-14">
        <span
          dir="ltr"
          className="min-w-0 select-all text-arena-body font-bold [overflow-wrap:anywhere]"
        >
          {path}
        </span>
        {isPublic ? (
          <button
            type="button"
            className="press pf-soft"
            onClick={() => send(false)}
            aria-live="polite"
          >
            {status === "copied" ? <Check size={16} /> : <Copy size={16} />}
            {t(status === "copied" ? "linkCopied" : "copyLink")}
          </button>
        ) : (
          <small className="pf-muted">{v("privateLink")}</small>
        )}
      </div>
      {isPublic && status === "failed" && (
        <p role="alert">
          {v("copyError")}{" "}
          <span className="select-all">{window.location.origin + path}</span>
        </p>
      )}
    </div>
  );
}
