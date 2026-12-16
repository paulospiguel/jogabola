"use server";

import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { profile, user as userTable } from "@/db/schema";
import { getAuthUser } from "@/lib/action-helpers";

export type UserRole = "captain" | "athlete";

export type OnboardingSurveyData = {
  role?: UserRole;
  intentions: string[];
  context: string;
  nationality?: string | null;
};

export async function completeOnboarding(role: UserRole) {
  const authUser = await getAuthUser();
  if (!authUser) return { success: false, error: "UNAUTHORIZED" };

  await db
    .update(userTable)
    .set({ role, onboardingCompleted: true, updatedAt: new Date() })
    .where(eq(userTable.id, authUser.id));

  return { success: true };
}

export async function saveSurvey(data: OnboardingSurveyData) {
  const authUser = await getAuthUser();
  if (!authUser) return { success: false, error: "UNAUTHORIZED" };

  const resolvedRole: UserRole =
    data.role === "athlete" ? "athlete" : "captain";

  const normalizedNationality =
    typeof data.nationality === "string" &&
    /^[a-zA-Z]{2}$/.test(data.nationality.trim())
      ? data.nationality.trim().toLowerCase()
      : null;

  const surveyData: Record<string, unknown> = {
    survey_v1: {
      role: resolvedRole,
      intentions: data.intentions.slice(0, 3),
      context: data.context,
      completedAt: new Date().toISOString(),
    },
    ...(normalizedNationality ? { nationality: normalizedNationality } : {}),
  };

  await db
    .insert(profile)
    .values({
      userId: authUser.id,
      role: resolvedRole,
      name: authUser.name,
      completed: false,
      customFields: surveyData,
    })
    .onConflictDoUpdate({
      target: profile.userId,
      set: {
        role: resolvedRole,
        customFields: sql`coalesce(${profile.customFields}, '{}'::jsonb) || ${JSON.stringify(surveyData)}::jsonb`,
      },
    });

  return { success: true };
}
