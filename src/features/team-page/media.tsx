"use client";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import styles from "./editor.module.css";
import type { Palette } from "./model";

export async function resize(file: Blob, width: number) {
  if (
    file.size > 10000000 ||
    !["image/png", "image/jpeg", "image/webp"].includes(file.type)
  )
    throw new Error();
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, width / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error();
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const data = canvas.toDataURL("image/webp", 0.78);
  if (data.length > 260000) throw new Error();
  return data;
}
export async function suggest(src: string): Promise<Palette> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error();
  ctx.drawImage(img, 0, 0, 48, 48);
  const { data } = ctx.getImageData(0, 0, 48, 48);
  const counts = new Map<string, number>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 160) continue;
    const hex =
      "#" +
      Array.from(data.slice(i, i + 3), v =>
        (Math.round(v / 17) * 17).toString(16).padStart(2, "0"),
      ).join("");
    counts.set(hex, (counts.get(hex) ?? 0) + 1);
  }
  const sorted = [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([color]) => color);
  if (!sorted.length) throw new Error();
  return [sorted[0], sorted[1] ?? "#fafafa", sorted[2] ?? "#f77128"];
}
export function Media({
  label,
  value,
  onChange,
  width = 320,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  width?: number;
}) {
  const t = useTranslations("teamPage");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <div className={styles.media}>
      <div className={styles.asset}>
        {value ? (
          <img src={value} alt={label} />
        ) : (
          <ImagePlus size={22} aria-hidden />
        )}
        <div>
          <b>{label}</b>
          <p>{t("imageFormats")}</p>
        </div>
      </div>
      <input
        hidden
        ref={fileInput}
        aria-label={label}
        disabled={busy}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={async e => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          setError(false);
          try {
            onChange(await resize(file, width));
          } catch {
            setError(true);
          } finally {
            setBusy(false);
          }
        }}
      />
      <div className={styles.actions}>
        <button
          type="button"
          className="press btn-press"
          disabled={busy}
          onClick={() => fileInput.current?.click()}
          aria-label={`${value ? t("replaceImage") : t("chooseImage")} · ${label}`}
        >
          {busy ? (
            <Loader2 className="animate-spin" size={16} />
          ) : (
            <ImagePlus size={16} />
          )}
          {busy
            ? t("processing")
            : value
              ? t("replaceImage")
              : t("chooseImage")}
        </button>
        {value && (
          <button
            type="button"
            disabled={busy}
            className="press"
            aria-label={`${t("remove")} · ${label}`}
            onClick={() => onChange("")}
          >
            <Trash2 size={15} />
            {t("remove")}
          </button>
        )}
      </div>
      {error && <p role="alert">{t("imageError")}</p>}
    </div>
  );
}
