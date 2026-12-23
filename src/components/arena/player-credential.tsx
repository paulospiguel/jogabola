"use client";

import { RefreshCw, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Loader } from "@/components/ui/loader";
import { ClubCard, type ClubCardData } from "./club-card";
import styles from "./player-credential.module.css";

interface Props {
  player: ClubCardData;
  publicUrl?: string;
  showcase?: boolean;
}

export function PlayerCredential({
  player,
  publicUrl,
  showcase = false,
}: Props) {
  const t = useTranslations("credentialActions");
  const [reverse, setReverse] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const visible = useRef<HTMLDivElement>(null);
  const side = reverse ? "back" : "front";

  async function share() {
    const node = visible.current;
    if (!node || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const { toBlob } = await import("html-to-image");
      await document.fonts.ready;
      await Promise.all(
        Array.from(node.querySelectorAll("img"), image => image.decode()),
      );
      const blob = await toBlob(node, {
        pixelRatio: 1080 / node.offsetWidth,
        preferredFontFormat: "woff2",
      });
      if (!blob) throw new Error("Empty card");
      const file = new File([blob], `jogabola-${side}.png`, {
        type: "image/png",
      });
      const url = publicUrl
        ? new URL(publicUrl, location.origin).href
        : undefined;
      if (
        navigator.canShare?.({ files: [file] }) &&
        navigator.userActivation?.isActive
      ) {
        await navigator.share({ files: [file], title: player.name, url });
      } else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = file.name;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        setMessage(t("saved"));
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setMessage(t("failed"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={showcase ? "w-full" : "mx-auto w-full max-w-[25rem]"}>
      <div
        className={showcase ? "grid grid-cols-1 gap-5 md:grid-cols-2" : "block"}
      >
        <div>
          {showcase && (
            <h2 className="mb-1 text-center font-sans text-arena-heading font-bold text-slate-300">
              {t(side)}
            </h2>
          )}
          <div key={side} className={styles.turn}>
            <div ref={visible} className="w-full">
              <ClubCard player={player} side={side} />
            </div>
          </div>
        </div>
        {showcase && (
          <div>
            <h2 className="mb-1 text-center font-sans text-arena-heading font-bold text-slate-300">
              {t(reverse ? "front" : "back")}
            </h2>
            <ClubCard player={player} side={reverse ? "front" : "back"} />
          </div>
        )}
      </div>
      <div
        className={`mt-5 flex flex-wrap justify-evenly gap-2 font-display font-bold uppercase ${showcase ? "text-arena-section md:text-arena-display md:px-12 md:gap-10" : "text-arena-section"}`}
      >
        <button
          type="button"
          className="press flex min-h-12 flex-1 items-center justify-center gap-2 rounded-arena-control border-2 border-[#c6ff00] bg-arena-night px-2 py-2 uppercase text-white disabled:opacity-60"
          aria-pressed={reverse}
          disabled={busy}
          onClick={() => {
            setMessage("");
            setReverse(!reverse);
          }}
        >
          <RefreshCw aria-hidden className="text-[#c6ff00]" />
          {t("flip")}
        </button>
        {(showcase || publicUrl) && (
          <button
            type="button"
            className="press flex min-h-12 flex-1 items-center justify-center gap-2 rounded-arena-control border-2 border-[#c6ff00] bg-arena-night px-2 py-2 uppercase text-white disabled:opacity-60"
            disabled={busy}
            aria-busy={busy}
            onClick={share}
          >
            {busy ? (
              <Loader className="size-6 text-[#c6ff00]" />
            ) : (
              <Share2 aria-hidden className="text-[#c6ff00]" />
            )}
            {t(showcase ? "share" : "shareCard")}
          </button>
        )}
      </div>
      <output className="block text-center text-arena-body">{message}</output>
    </div>
  );
}
