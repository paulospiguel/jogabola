"use client";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import s from "./gallery.module.css";
import { keyed } from "./presentation";

export function Gallery({ photos, name }: { photos: string[]; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const t = useTranslations("teamPage");
  const title = (i: number) => t("photoOf", { name, index: i + 1 });
  const step = (delta: number) =>
    setIndex(i => (i + delta + photos.length) % photos.length);
  return (
    <>
      <div data-block="gallery" data-count={photos.length}>
        {keyed(photos, src => src.slice(-40)).map(({ id, item: src }, i) => (
          <button
            type="button"
            className="press"
            data-part="photo"
            key={id}
            onClick={() => {
              setIndex(i);
              dialog.current?.showModal();
            }}
          >
            <img loading="lazy" decoding="async" src={src} alt={title(i)} />
            <ZoomIn aria-hidden />
          </button>
        ))}
      </div>
      {/* Shortcuts only: Escape and the buttons below do the same. */}
      {/* react-doctor-disable-next-line react-doctor/no-noninteractive-element-interactions */}
      <dialog
        ref={dialog}
        className={s.viewer}
        aria-label={t("gallery")}
        onKeyDown={e => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
        onClick={e => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <button
          type="button"
          className="press"
          aria-label={t("close")}
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <img src={photos[index]} alt={title(index)} />
        {photos.length > 1 && (
          <div>
            <button
              type="button"
              className="press"
              aria-label={t("prevPhoto")}
              onClick={() => step(-1)}
            >
              <ChevronLeft />
            </button>
            <span aria-live="polite">
              {index + 1} / {photos.length}
            </span>
            <button
              type="button"
              className="press"
              aria-label={t("nextPhoto")}
              onClick={() => step(1)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
