"use server";

import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { sanitizeAvatarConfig } from "@/components/avatar3d/avatar-config";
import { db } from "@/db/client";
import { profile as profileTable, user } from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import { isAllowedServerProfileImage } from "@/lib/profile-image";
import { getPresignedUploadUrl, getR2PublicUrl } from "@/lib/s3";
import { classifyErrorSafely } from "@/lib/safe-error";
import {
  requestAvatarUploadSchema,
  saveAvatarConfigSchema,
  updateProfileSchema,
} from "@/schemas/profile.schema";

const AVATAR_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export interface AthleteProfileDetails {
  phone?: string | null;
  bio?: string | null;
  nationality?: string | null;
  birthDate?: string | null;
  preferredFoot?: "right" | "left" | "both" | null;
  shirtNumber?: number | null;
}

export const requestAvatarUploadUrl = withAuthAction(
  requestAvatarUploadSchema,
  async (authUser, data) => {
    const normalized = data.contentType.trim().toLowerCase();
    const contentType = normalized === "image/jpg" ? "image/jpeg" : normalized;
    const ext = AVATAR_MIME_TO_EXT[contentType];

    if (!ext) {
      return { success: false, error: { code: "INVALID_FILE_TYPE" } };
    }

    const key = `avatars/${authUser.id}/${randomUUID()}.${ext}`;
    try {
      const uploadUrl = await getPresignedUploadUrl(key, contentType);
      const publicUrl = getR2PublicUrl(key);
      return {
        success: true,
        data: {
          uploadUrl,
          publicUrl,
          headers: { "Content-Type": contentType },
        },
      };
    } catch (error) {
      console.error(
        "profile:requestAvatarUploadUrl failed",
        classifyErrorSafely(error),
      );
      return { success: false, error: { code: "PRESIGNED_URL_ERROR" } };
    }
  },
);

export const updateUserProfile = withAuthAction(
  updateProfileSchema,
  async (authUser, data) => {
    try {
      const [currentUser] = await db
        .select({ image: user.image })
        .from(user)
        .where(eq(user.id, authUser.id))
        .limit(1);

      if (!currentUser) {
        return { success: false, error: { code: "PROFILE_NOT_FOUND" } };
      }

      if (
        data.image !== undefined &&
        !isAllowedServerProfileImage(
          data.image,
          currentUser.image ?? null,
          authUser.id,
        )
      ) {
        return {
          success: false,
          error: { code: "VALIDATION_IMAGE_URL_INVALID" },
        };
      }

      const userPatch: {
        name: string;
        updatedAt: Date;
        image?: string | null;
      } = {
        name: data.name,
        updatedAt: new Date(),
      };
      if (data.image !== undefined) {
        userPatch.image = data.image;
      }

      const [updatedUser] = await db
        .update(user)
        .set(userPatch)
        .where(eq(user.id, authUser.id))
        .returning({
          id: user.id,
          name: user.name,
          email: user.email,
          emailVerified: user.emailVerified,
          image: user.image,
          role: user.role,
          createdAt: user.createdAt,
        });

      if (!updatedUser) {
        return { success: false, error: { code: "PROFILE_NOT_FOUND" } };
      }

      const metadataPatch: Record<string, unknown> = {
        phone: data.phone ? data.phone : null,
        bio: data.bio ? data.bio : null,
        nationality: data.nationality ? data.nationality.toLowerCase() : null,
        birthDate: data.birthDate ? data.birthDate : null,
        preferredFoot: data.preferredFoot ? data.preferredFoot : null,
        shirtNumber: data.shirtNumber ?? null,
      };

      await db
        .insert(profileTable)
        .values({
          userId: authUser.id,
          role: updatedUser.role ?? "athlete",
          name: data.name,
          completed: true,
          customFields: metadataPatch,
        })
        .onConflictDoUpdate({
          target: profileTable.userId,
          set: {
            name: data.name,
            completed: true,
            customFields: sql`coalesce(${profileTable.customFields}, '{}'::jsonb) || ${JSON.stringify(metadataPatch)}::jsonb`,
          },
        });

      revalidatePath("/arena/profile");
      revalidatePath("/arena");
      revalidatePath("/arena/squads");

      return { success: true, data: updatedUser };
    } catch (error) {
      console.error(
        "profile:updateUserProfile failed",
        classifyErrorSafely(error),
      );
      return { success: false, error: { code: "PROFILE_UPDATE_FAILED" } };
    }
  },
);

export const saveUserAvatarConfig = withAuthAction(
  saveAvatarConfigSchema,
  async (authUser, data) => {
    const sanitized = sanitizeAvatarConfig(data);
    if (!sanitized) {
      return { success: false, error: { code: "INVALID_AVATAR_CONFIG" } };
    }

    try {
      const [currentUser] = await db
        .select({ name: user.name, role: user.role })
        .from(user)
        .where(eq(user.id, authUser.id))
        .limit(1);

      if (!currentUser) {
        return { success: false, error: { code: "PROFILE_NOT_FOUND" } };
      }

      const patch = { avatarConfig: sanitized };

      await db
        .insert(profileTable)
        .values({
          userId: authUser.id,
          role: currentUser.role ?? "athlete",
          name: currentUser.name,
          completed: true,
          customFields: patch,
        })
        .onConflictDoUpdate({
          target: profileTable.userId,
          set: {
            customFields: sql`coalesce(${profileTable.customFields}, '{}'::jsonb) || ${JSON.stringify(patch)}::jsonb`,
          },
        });

      revalidatePath("/arena/profile");
      revalidatePath("/arena/squads");

      return { success: true, data: sanitized };
    } catch (error) {
      console.error(
        "profile:saveUserAvatarConfig failed",
        classifyErrorSafely(error),
      );
      return { success: false, error: { code: "AVATAR_SAVE_FAILED" } };
    }
  },
);
