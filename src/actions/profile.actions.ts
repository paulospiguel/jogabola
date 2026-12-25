"use server";

import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import {
  playerPublicProfiles,
  profile as profileTable,
  user,
} from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import { getPublishBlocker } from "@/lib/player-profile";
import { extractAthleteProfileDetails } from "@/lib/profile-details";
import { isAllowedServerProfileImage } from "@/lib/profile-image";
import { getPresignedUploadUrl, getR2PublicUrl } from "@/lib/s3";
import { classifyErrorSafely } from "@/lib/safe-error";
import {
  requestAvatarUploadSchema,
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
      const result = await db.transaction(async tx => {
        const [currentUser] = await tx
          .select({ image: user.image })
          .from(user)
          .where(eq(user.id, authUser.id))
          .limit(1)
          .for("update");

        if (!currentUser) {
          return {
            success: false as const,
            error: { code: "PROFILE_NOT_FOUND" },
          };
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
            success: false as const,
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

        const [updatedUser] = await tx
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
          return {
            success: false as const,
            error: { code: "PROFILE_NOT_FOUND" },
          };
        }

        // Hold the same account lock as the publication action. Regaining eligibility
        // must never restore visibility from a previous or legacy consent.
        if (data.birthDate !== undefined) {
          const [before] = await tx
            .select({ customFields: profileTable.customFields })
            .from(profileTable)
            .where(eq(profileTable.userId, authUser.id))
            .limit(1);
          const oldBirthDate = extractAthleteProfileDetails(
            before?.customFields,
          ).birthDate;
          if (
            getPublishBlocker(data.birthDate) ||
            getPublishBlocker(oldBirthDate)
          ) {
            await tx
              .update(playerPublicProfiles)
              .set({ isPublic: false, updatedAt: new Date() })
              .where(eq(playerPublicProfiles.userId, authUser.id));
          }
        }
        const metadataPatch: Record<string, unknown> = {
          phone: data.phone ? data.phone : null,
          bio: data.bio ? data.bio : null,
          nationality: data.nationality ? data.nationality.toLowerCase() : null,
          ...(data.birthDate !== undefined
            ? { birthDate: data.birthDate || null }
            : {}),
          preferredFoot: data.preferredFoot ? data.preferredFoot : null,
          shirtNumber: data.shirtNumber ?? null,
        };

        await tx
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

        return { success: true as const, data: updatedUser };
      });
      if (!result.success) return result;
      revalidatePath("/arena/profile");
      revalidatePath("/arena/profile/public");
      revalidatePath("/players/[handle]", "page");
      revalidatePath("/arena");
      revalidatePath("/arena/squads");

      return result;
    } catch (error) {
      console.error(
        "profile:updateUserProfile failed",
        classifyErrorSafely(error),
      );
      return { success: false, error: { code: "PROFILE_UPDATE_FAILED" } };
    }
  },
);
