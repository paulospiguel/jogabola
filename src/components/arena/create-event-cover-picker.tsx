"use client";

import { ImagePlus, Pencil, Trash2 } from "lucide-react";
import type { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Loader } from "@/components/ui/loader";
import { useToast } from "@/hooks/use-toast-custom";
import { uploadEventCoverFile } from "@/lib/event-cover-upload";

import { EVENT_COVER_ALLOWED_TYPES } from "@/schemas/event-cover.schema";

interface CreateEventCoverPickerProps {
  value: string | null;
  teamId?: number;
  onChange: (url: string | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
  t: ReturnType<typeof useTranslations<"arenaCreateEvent">>;
}

/**
 * Cover-image picker laid over the preview banner of the create-event modal.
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
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  function updateUploading(next: boolean) {
    setUploading(next);
    onUploadingChange?.(next);
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError(null);

    updateUploading(true);

    try {
      const result = await uploadEventCoverFile(file, teamId);
      if (result.success) {
        onChange(result.coverImageUrl);
      } else {
        const message = t(`cover.errors.${result.reason}`);
        setUploadError(message);
        toast.error(message);
      }
    } catch {
      const message = t("cover.errors.uploadFailed");
      setUploadError(message);
      toast.error(message);
    } finally {
      updateUploading(false);
    }
  }

  function handleRemove() {
    onChange(null);
  }

  return (
    <div className="absolute top-2 right-2 flex gap-2">
      <input
        ref={inputRef}
        type="file"
        accept={EVENT_COVER_ALLOWED_TYPES.join(",")}
        onChange={handleFileChange}
        className="hidden"
        aria-label={t("cover.uploadAria")}
      />
      {value && (
        <button
          type="button"
          disabled={uploading}
          onClick={handleRemove}
          aria-label={t("cover.remove")}
          className="press grid size-11 place-items-center rounded-arena-control bg-black/55 text-white"
        >
          <Trash2 size={18} />
        </button>
      )}
      <button
        aria-busy={uploading}
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="press flex min-h-11 items-center gap-2 rounded-arena-control bg-black/55 px-3 text-arena-body font-bold text-white"
      >
        {uploading ? (
          <Loader />
        ) : value ? (
          <Pencil size={16} aria-hidden />
        ) : (
          <ImagePlus size={18} aria-hidden />
        )}
        {t("cover.changeImage")}
      </button>
      {uploadError && (
        <span role="alert" className="sr-only">
          {uploadError}
        </span>
      )}
    </div>
  );
}
