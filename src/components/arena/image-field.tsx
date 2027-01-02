"use client";

import { Camera, Trash2 } from "lucide-react";
import { type ReactNode, useRef } from "react";
import { Loader } from "@/components/ui/loader";

interface ImageFieldProps {
  /** Current image or placeholder. The camera badge floats over its corner. */
  preview: ReactNode;
  title: string;
  hint?: string;
  uploadLabel: string;
  removeLabel: string;
  busy?: boolean;
  disabled?: boolean;
  onFile: (file: File) => void;
  /** Omit when there is nothing to remove. */
  onRemove?: () => void;
}

/** Compact image picker: the preview itself opens the file dialog. */
export function ImageField({
  preview,
  title,
  hint,
  uploadLabel,
  removeLabel,
  busy = false,
  disabled = false,
  onFile,
  onRemove,
}: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const locked = busy || disabled;

  return (
    <div className="flex min-w-0 items-center gap-4">
      <input
        ref={inputRef}
        hidden
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={uploadLabel}
        disabled={locked}
        onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      <button
        type="button"
        aria-busy={busy}
        aria-label={uploadLabel}
        title={uploadLabel}
        disabled={locked}
        onClick={() => inputRef.current?.click()}
        className="press group relative shrink-0 rounded-arena-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arena-primary disabled:cursor-not-allowed"
      >
        {preview}
        <span className="absolute -right-1.5 -bottom-1.5 flex size-7 items-center justify-center rounded-full border-2 border-arena-surface bg-arena-primary text-arena-on-primary transition-transform group-hover:scale-110 motion-reduce:transform-none">
          {busy ? (
            <Loader className="size-3.5" />
          ) : (
            <Camera size={14} strokeWidth={2.2} aria-hidden="true" />
          )}
        </span>
      </button>

      <div className="min-w-0 flex-1">
        <b className="block text-arena-body font-bold text-arena-text">
          {title}
        </b>
        {hint && (
          <span className="mt-0.5 block text-arena-meta text-arena-text-muted">
            {hint}
          </span>
        )}
      </div>

      {onRemove && (
        <button
          type="button"
          disabled={locked}
          onClick={onRemove}
          aria-label={removeLabel}
          title={removeLabel}
          className="press flex size-11 shrink-0 items-center justify-center rounded-arena-control text-arena-text-sec transition-colors hover:bg-arena-danger/10 hover:text-arena-danger disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Trash2 size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
