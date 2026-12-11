"use client";

import { ZoomIn, ZoomOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { AvatarLoupeState } from "./focus-zoom";

interface AvatarZoomLoupeProps {
  loupe: AvatarLoupeState | null;
  zoomed: boolean;
  onResetZoom: () => void;
  resetClassName?: string;
}

export function AvatarZoomLoupe({
  loupe,
  zoomed,
  onResetZoom,
  resetClassName,
}: AvatarZoomLoupeProps) {
  const t = useTranslations("avatar3d.zoom");

  return (
    <>
      {loupe && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-30 flex flex-col items-center"
          style={{
            transform: `translate3d(${loupe.x}px, ${loupe.y}px, 0) translate(-50%, -22px)`,
          }}
        >
          <div
            className={cn(
              "relative flex size-11 items-center justify-center rounded-full border-2 backdrop-blur-[1.5px] transition-transform duration-150",
              loupe.zoomed
                ? "border-arena-info/90 bg-arena-bg/45 text-arena-info shadow-[0_0_20px_rgba(56,189,248,0.35)]"
                : "border-arena-primary/90 bg-arena-bg/35 text-arena-primary shadow-[0_0_22px_rgba(124,255,79,0.35)]",
            )}
          >
            {loupe.zoomed ? (
              <ZoomOut size={17} strokeWidth={2.3} />
            ) : (
              <ZoomIn size={17} strokeWidth={2.3} />
            )}
          </div>
          <span className="mt-1.5 rounded-full border border-arena-border/90 bg-arena-bg/90 px-2 py-0.5 text-[9.5px] font-bold tracking-wider whitespace-nowrap text-arena-text uppercase shadow-md backdrop-blur">
            {loupe.zoomed ? t("reset") : t(`zones.${loupe.zone}`)}
          </span>
        </div>
      )}

      {zoomed && (
        <button
          type="button"
          onClick={onResetZoom}
          aria-label={t("resetAria")}
          className={cn(
            "press absolute z-20 flex min-h-8 items-center gap-1.5 rounded-full border border-arena-info/45 bg-arena-bg/85 px-2.5 text-[11px] font-bold tracking-wider text-arena-info uppercase backdrop-blur transition-colors hover:bg-arena-info/15",
            resetClassName,
          )}
        >
          <ZoomOut size={13} strokeWidth={2.3} aria-hidden="true" />
          <span>{t("reset")}</span>
        </button>
      )}
    </>
  );
}
