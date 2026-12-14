"use client";

import { ImagePlus, Loader2, Pencil, Trash2 } from "lucide-react";
import type { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast-custom";
import { uploadEventCoverFile } from "@/lib/event-cover-upload";
import { cn } from "@/lib/utils";
import { EVENT_COVER_ALLOWED_TYPES } from "@/schemas/event-cover.schema";

interface CreateEventCoverPickerProps {
  value: string | null;
  teamId?: number;
  onChange: (url: string | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
  t: ReturnType<typeof useTranslations<"arenaCreateEvent">>;
}

/**
 * Horizontal cover-image picker placed at the top of the create-event modal.
 * Uploads directly to R2 via presigned URL and stores the public URL on form state.
 */
export function CreateEventCoverPicker({
  value,
  teamId,
  onChange,
  onUploadingChange,
  t,
}: CreateEventCoverPickerProps) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const displayUrl = previewUrl ?? value;

  function updateUploading(next: boolean) {
    setUploading(next);
    onUploadingChange?.(next);
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError(null);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return objectUrl;
    });
    updateUploading(true);

    try {
      const result = await uploadEventCoverFile(file, teamId);
      if (result.success) {
        onChange(result.coverImageUrl);
        setPreviewUrl(prev => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
      } else {
        const message = t(`cover.errors.${result.reason}`);
        setUploadError(message);
        toast.error(message);
        setPreviewUrl(prev => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
      }
    } catch {
      const message = t("cover.errors.uploadFailed");
      setUploadError(message);
      toast.error(message);
      setPreviewUrl(prev => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    } finally {
      updateUploading(false);
    }
  }

  function handleRemove() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    onChange(null);
  }

  return (
    <div className="relative w-full">
      <input
        ref={inputRef}
        type="file"
        accept={EVENT_COVER_ALLOWED_TYPES.join(",")}
        onChange={handleFileChange}
        className="hidden"
        aria-label={t("cover.uploadAria")}
      />

      {displayUrl ? (
        <div className="group relative h-28 sm:h-32 w-full overflow-hidden rounded-xl border border-arena-border bg-[#0B0F14]/50">
          {/* biome-ignore lint/performance/noImgElement: dynamic user-uploaded R2 cover or local blob preview */}
          <img
            src={displayUrl}
            alt={t("cover.previewAlt")}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

          {uploading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
              <Loader2 className="size-5 animate-spin text-arena-primary" />
            </div>
          ) : (
            <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="press flex h-7 items-center gap-1.5 rounded-lg border border-white/15 bg-black/70 px-2.5 text-[11px] font-bold text-white backdrop-blur-sm hover:bg-black/85 transition-colors"
              >
                <Pencil className="size-3" />
                <span>{t("cover.change")}</span>
              </button>
              <button
                type="button"
                onClick={handleRemove}
                aria-label={t("cover.remove")}
                className="press flex size-7 items-center justify-center rounded-lg border border-white/15 bg-black/70 text-white/85 backdrop-blur-sm hover:bg-red-500/80 hover:text-white transition-colors"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={cn(
            "press flex h-24 sm:h-28 w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-arena-border/80 bg-[#0B0F14]/35 px-4 text-center transition-colors",
            "hover:border-arena-primary/50 hover:bg-arena-surface-el/40",
          )}
        >
          <div className="flex size-8 items-center justify-center rounded-lg bg-arena-surface-el text-arena-text-sec">
            {uploading ? (
              <Loader2 className="size-4 animate-spin text-arena-primary" />
            ) : (
              <ImagePlus className="size-4" />
            )}
          </div>
          <span className="text-[11px] font-bold text-arena-text-sec leading-tight">
            {t("cover.add")}
          </span>
          <span className="text-[10px] text-arena-text-muted leading-tight">
            {t("cover.hint")}
          </span>
        </button>
      )}
      {uploadError && (
        <p className="mt-1.5 text-[11px] font-semibold text-red-400">
          {uploadError}
        </p>
      )}
    </div>
  );
}
