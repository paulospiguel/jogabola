import {
  requestTeamLogoUploadUrl,
  updateTeamLogo,
} from "@/actions/team-settings.actions";
import {
  TEAM_LOGO_ALLOWED_TYPES,
  TEAM_LOGO_MAX_SIZE_BYTES,
} from "@/schemas/team-settings.schema";

const ALLOWED_LOGO_TYPES: ReadonlySet<string> = new Set(
  TEAM_LOGO_ALLOWED_TYPES,
);

export type TeamLogoValidationError = "invalidType" | "tooLarge";

export function normalizeTeamLogoMimeType(mimeType: string): string {
  const normalized = mimeType.trim().toLowerCase();
  return normalized === "image/jpg" ? "image/jpeg" : normalized;
}

export function validateTeamLogoFile(
  file: File,
):
  | { ok: true; contentType: string }
  | { ok: false; reason: TeamLogoValidationError } {
  const contentType = normalizeTeamLogoMimeType(file.type);
  if (!ALLOWED_LOGO_TYPES.has(contentType)) {
    return { ok: false, reason: "invalidType" };
  }
  if (file.size > TEAM_LOGO_MAX_SIZE_BYTES) {
    return { ok: false, reason: "tooLarge" };
  }
  return { ok: true, contentType };
}

export type TeamLogoUploadResult =
  | { success: true; logoUrl: string | null }
  | {
      success: false;
      reason: "invalidType" | "tooLarge" | "uploadFailed" | "saveFailed";
    };

export async function uploadTeamLogoFile(
  teamId: number,
  file: File,
): Promise<TeamLogoUploadResult> {
  const validation = validateTeamLogoFile(file);
  if (!validation.ok) {
    return { success: false, reason: validation.reason };
  }

  const presign = await requestTeamLogoUploadUrl({
    teamId,
    contentType: validation.contentType,
    sizeBytes: file.size,
  });

  if (!presign.success) {
    const code = presign.error.code;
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

  const saved = await updateTeamLogo({
    teamId,
    logoUrl: presign.data.publicUrl,
  });

  if (!saved.success) {
    return { success: false, reason: "saveFailed" };
  }

  return { success: true, logoUrl: saved.data.logoUrl };
}
