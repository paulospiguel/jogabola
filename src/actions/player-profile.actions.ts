"use server";

import { and, count, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import {
  playerCareerEntries,
  playerFollows,
  playerPublicProfiles,
  profile,
  user as userTable,
} from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import {
  getPublishBlocker,
  MAX_CAREER_ENTRIES,
  normalizeInstagram,
  normalizeTikTok,
  normalizeWebsite,
  normalizeX,
  normalizeYouTube,
} from "@/lib/player-profile";
import { extractAthleteProfileDetails } from "@/lib/profile-details";
import { isAllowedServerProfileImage } from "@/lib/profile-image";
import { classifyErrorSafely } from "@/lib/safe-error";
import {
  careerEntryIdSchema,
  careerEntrySchema,
  followPlayerSchema,
  publicProfileSettingsSchema,
} from "@/schemas/player-profile.schema";

const SETTINGS_PATH = "/arena/profile/public";

async function getBirthDate(userId: string) {
  const [row] = await db
    .select({ customFields: profile.customFields })
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1);
  return extractAthleteProfileDetails(row?.customFields).birthDate;
}

function isUniqueViolation(error: unknown) {
  const candidate = error as { code?: string; cause?: { code?: string } };
  return candidate?.code === "23505" || candidate?.cause?.code === "23505";
}

function resolveEffectiveBirthDate(
  incomingBirthYear: string | undefined,
  existingBirthDate: string | null | undefined,
): string | null {
  if (incomingBirthYear === undefined) {
    return existingBirthDate ?? null;
  }
  const trimmed = incomingBirthYear.trim();
  if (!trimmed) return null;
  if (existingBirthDate?.startsWith(`${trimmed}-`)) {
    return existingBirthDate;
  }
  return `${trimmed}-01-01`;
}

export const savePublicProfile = withAuthAction(
  publicProfileSettingsSchema,
  async (authUser, data) => {
    const needsBirthDateLookup = data.isPublic || data.birthYear !== undefined;
    const existingBirthDate = needsBirthDateLookup
      ? await getBirthDate(authUser.id)
      : null;
    const effectiveBirthDate = resolveEffectiveBirthDate(
      data.birthYear,
      existingBirthDate,
    );

    if (data.isPublic) {
      const blocker = getPublishBlocker(effectiveBirthDate);
      if (blocker) return { success: false, error: { code: blocker } };
    }

    if (data.image !== undefined) {
      const [currentUser] = await db
        .select({ image: userTable.image })
        .from(userTable)
        .where(eq(userTable.id, authUser.id))
        .limit(1);
      if (
        !isAllowedServerProfileImage(
          data.image,
          currentUser?.image ?? null,
          authUser.id,
        )
      ) {
        return {
          success: false,
          error: { code: "VALIDATION_IMAGE_URL_INVALID" },
        };
      }
    }

    const values = {
      handle: data.handle,
      isPublic: data.isPublic,
      city: data.city || null,
      instagramHandle: normalizeInstagram(data.instagram) || null,
      openToTeams: data.openToTeams,
      showVerifiedHistory: data.showVerifiedHistory,
      updatedAt: new Date(),
    };

    try {
      await db
        .insert(playerPublicProfiles)
        .values({ userId: authUser.id, ...values })
        .onConflictDoUpdate({
          target: playerPublicProfiles.userId,
          set: values,
        });

      if (data.image !== undefined) {
        await db
          .update(userTable)
          .set({ image: data.image, updatedAt: new Date() })
          .where(eq(userTable.id, authUser.id));
      }

      const metadataPatch: Record<string, unknown> = {};
      if (data.bio !== undefined) {
        metadataPatch.bio = data.bio || null;
      }
      if (data.nationality !== undefined) {
        metadataPatch.nationality = data.nationality
          ? data.nationality.toLowerCase()
          : null;
      }
      if (data.birthYear !== undefined) {
        metadataPatch.birthDate = effectiveBirthDate;
      }
      if (
        data.tiktok !== undefined ||
        data.youtube !== undefined ||
        data.x !== undefined ||
        data.website !== undefined
      ) {
        metadataPatch.socialLinks = {
          tiktok: data.tiktok ? normalizeTikTok(data.tiktok) || null : null,
          youtube: data.youtube ? normalizeYouTube(data.youtube) || null : null,
          x: data.x ? normalizeX(data.x) || null : null,
          website: data.website ? normalizeWebsite(data.website) || null : null,
        };
      }

      if (Object.keys(metadataPatch).length > 0) {
        await db
          .insert(profile)
          .values({
            userId: authUser.id,
            role: "athlete",
            name: authUser.name,
            completed: true,
            customFields: metadataPatch,
          })
          .onConflictDoUpdate({
            target: profile.userId,
            set: {
              customFields: sql`coalesce(${profile.customFields}, '{}'::jsonb) || ${JSON.stringify(metadataPatch)}::jsonb`,
            },
          });
      }
    } catch (error) {
      if (isUniqueViolation(error)) {
        return { success: false, error: { code: "HANDLE_TAKEN" } };
      }
      console.error("playerProfile:save failed", classifyErrorSafely(error));
      return { success: false, error: { code: "SAVE_FAILED" } };
    }

    revalidatePath(SETTINGS_PATH);
    revalidatePath("/arena/profile");
    revalidatePath(`/players/${data.handle}`);
    return { success: true, data: { handle: data.handle } };
  },
);

export const setPlayerFollow = withAuthAction(
  followPlayerSchema,
  async (authUser, data) => {
    const [target] = await db
      .select({
        userId: playerPublicProfiles.userId,
        isPublic: playerPublicProfiles.isPublic,
      })
      .from(playerPublicProfiles)
      .where(eq(playerPublicProfiles.handle, data.handle))
      .limit(1);

    if (!target) return { success: false, error: { code: "NOT_FOUND" } };
    if (target.userId === authUser.id) {
      return { success: false, error: { code: "CANNOT_FOLLOW_SELF" } };
    }

    if (data.follow) {
      const closed =
        !target.isPublic ||
        getPublishBlocker(await getBirthDate(target.userId)) !== null;
      if (closed) return { success: false, error: { code: "NOT_FOUND" } };
      await db
        .insert(playerFollows)
        .values({ followerId: authUser.id, followedId: target.userId })
        .onConflictDoNothing();
    } else {
      // Always allowed, even after the profile was closed.
      await db
        .delete(playerFollows)
        .where(
          and(
            eq(playerFollows.followerId, authUser.id),
            eq(playerFollows.followedId, target.userId),
          ),
        );
    }

    revalidatePath(`/players/${data.handle}`);
    return { success: true, data: { following: data.follow } };
  },
);

export const addCareerEntry = withAuthAction(
  careerEntrySchema,
  async (authUser, data) => {
    const [existing] = await db
      .select({ total: count() })
      .from(playerCareerEntries)
      .where(eq(playerCareerEntries.userId, authUser.id));
    if ((existing?.total ?? 0) >= MAX_CAREER_ENTRIES) {
      return { success: false, error: { code: "CAREER_LIMIT" } };
    }

    const [entry] = await db
      .insert(playerCareerEntries)
      .values({ userId: authUser.id, ...data })
      .returning({ id: playerCareerEntries.id });

    revalidatePath(SETTINGS_PATH);
    return { success: true, data: { id: entry.id } };
  },
);

export const removeCareerEntry = withAuthAction(
  careerEntryIdSchema,
  async (authUser, data) => {
    await db
      .delete(playerCareerEntries)
      .where(
        and(
          eq(playerCareerEntries.id, data.id),
          eq(playerCareerEntries.userId, authUser.id),
        ),
      );

    revalidatePath(SETTINGS_PATH);
    return { success: true, data: { id: data.id } };
  },
);
