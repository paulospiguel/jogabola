"use client";
import { Image as ImageIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ImageField } from "@/components/arena/image-field";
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
  async function pick(file: File) {
    setBusy(true);
    setError(false);
    try {
      onChange(await resize(file, width));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={styles.media}>
      <ImageField
        preview={
          <span className="flex size-16 items-center justify-center overflow-hidden rounded-arena-card border border-arena-border bg-arena-surface-el text-arena-text-sec">
            {value ? (
              <img src={value} alt="" className="size-full object-contain" />
            ) : (
              <ImageIcon size={24} strokeWidth={1.8} aria-hidden />
            )}
          </span>
        }
        title={label}
        hint={t("imageFormats")}
        uploadLabel={`${value ? t("replaceImage") : t("chooseImage")} · ${label}`}
        removeLabel={`${t("remove")} · ${label}`}
        busy={busy}
        onFile={file => void pick(file)}
        onRemove={value ? () => onChange("") : undefined}
      />
      {error && <p role="alert">{t("imageError")}</p>}
    </div>
  );
}
