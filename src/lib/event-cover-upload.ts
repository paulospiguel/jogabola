import {
  requestEventCoverUploadUrl,
  uploadLocalEventCover,
} from "@/actions/match-sessions.actions";
import {
  EVENT_COVER_ALLOWED_TYPES,
  EVENT_COVER_MAX_SIZE_BYTES,
} from "@/schemas/event-cover.schema";

const ALLOWED_COVER_TYPES: ReadonlySet<string> = new Set(
  EVENT_COVER_ALLOWED_TYPES,
);

export type EventCoverValidationError = "invalidType" | "tooLarge";

export function normalizeEventCoverMimeType(mimeType: string): string {
  const normalized = mimeType.trim().toLowerCase();
  return normalized === "image/jpg" ? "image/jpeg" : normalized;
}

export function validateEventCoverFile(
  file: File,
):
  | { ok: true; contentType: string }
  | { ok: false; reason: EventCoverValidationError } {
  const contentType = normalizeEventCoverMimeType(file.type);
  if (!ALLOWED_COVER_TYPES.has(contentType)) {
    return { ok: false, reason: "invalidType" };
  }
  if (file.size > EVENT_COVER_MAX_SIZE_BYTES) {
    return { ok: false, reason: "tooLarge" };
  }
  return { ok: true, contentType };
}

export type EventCoverUploadResult =
  | { success: true; coverImageUrl: string }
  | {
      success: false;
      reason: "invalidType" | "tooLarge" | "uploadFailed";
    };

export async function uploadEventCoverFile(
  file: File,
  teamId?: number,
): Promise<EventCoverUploadResult> {
  const validation = validateEventCoverFile(file);
  if (!validation.ok) {
    return { success: false, reason: validation.reason };
  }

  const presign = await requestEventCoverUploadUrl({
    teamId,
    contentType: validation.contentType,
    sizeBytes: file.size,
  });

  if (!presign.success) {
    const code = presign.error.code;
    if (code === "STORAGE_NOT_CONFIGURED") {
      const formData = new FormData();
      formData.set("file", file);
      if (teamId !== undefined) {
        formData.set("teamId", String(teamId));
      }
      const localResult = await uploadLocalEventCover(formData);
      if (localResult.success) {
        return {
          success: true,
          coverImageUrl: localResult.data.coverImageUrl,
        };
      }
      return { success: false, reason: "uploadFailed" };
    }
    if (code === "INVALID_FILE_TYPE") {
      return { success: false, reason: "invalidType" };
    }
    if (code === "FILE_TOO_LARGE") {
      return { success: false, reason: "tooLarge" };
    }
    return { success: false, reason: "uploadFailed" };
  }

  const putRes = await fetch(presign.data.uploadUrl, {
    method: "PUT",
    headers: presign.data.headers,
    body: file,
  });

  if (!putRes.ok) {
    return { success: false, reason: "uploadFailed" };
  }

  return { success: true, coverImageUrl: presign.data.publicUrl };
}
