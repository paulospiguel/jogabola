"use client";

import { useState } from "react";
import { requestAvatarUploadUrl } from "@/actions/profile.actions";

const MAX_INPUT_BYTES = 5 * 1024 * 1024;
const TARGET_SIZE = 320;

async function compressAvatarImage(file: File): Promise<{
  blob: Blob;
  contentType: string;
  dataUrl: string;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("IMAGE_LOAD_FAILED"));
      el.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = TARGET_SIZE;
    canvas.height = TARGET_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("CANVAS_UNAVAILABLE");

    // Center-crop to square so portrait/landscape photos frame the athlete cleanly.
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = Math.max(0, (img.naturalWidth - side) / 2);
    const sy = Math.max(0, (img.naturalHeight - side) / 2);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, TARGET_SIZE, TARGET_SIZE);

    const contentType = "image/jpeg";
    const dataUrl = canvas.toDataURL(contentType, 0.84);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        result => (result ? resolve(result) : reject(new Error("BLOB_FAILED"))),
        contentType,
        0.84,
      );
    });

    return { blob, contentType, dataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function useAvatarUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function uploadAvatar(file: File): Promise<string | null> {
    setError(null);
    if (!file.type.startsWith("image/") || file.size > MAX_INPUT_BYTES) {
      setError("INVALID");
      return null;
    }

    setIsUploading(true);
    try {
      const { blob, contentType, dataUrl } = await compressAvatarImage(file);
      const presigned = await requestAvatarUploadUrl({
        contentType,
        sizeBytes: blob.size,
      });

      if (presigned.success) {
        try {
          const putRes = await fetch(presigned.data.uploadUrl, {
            method: "PUT",
            headers: presigned.data.headers,
            body: blob,
          });
          if (putRes.ok) {
            return presigned.data.publicUrl;
          }
        } catch {
          // Local environments without R2 CORS fall back to compact JPEG data URL.
        }
      }

      if (dataUrl.length <= 280_000) {
        return dataUrl;
      }

      setError("INVALID");
      return null;
    } catch {
      setError("INVALID");
      return null;
    } finally {
      setIsUploading(false);
    }
  }

  return { uploadAvatar, isUploading, error, clearError: () => setError(null) };
}
