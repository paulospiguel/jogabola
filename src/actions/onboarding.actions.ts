"use server";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { profile, user } from "@/db/schema";
import { getAuthUser } from "@/lib/action-helpers";
import { isPreLaunchEligible } from "@/lib/launch-gate";
import {
  roleSchema,
  type SurveyData,
  surveySchema,
  type UserRole,
} from "@/lib/onboarding";

type Result =
  | { success: true }
  | {
      success: false;
      reason:
        | "sessionChanged"
        | "invalid"
        | "roleChanged"
        | "alreadyCompleted"
        | "alreadySaved"
        | "alreadySkipped";
    };

// Saving the first choice allows a refresh to resume the optional questions.
export async function saveOnboardingRole(
  accountId: string,
  role: UserRole,
): Promise<Result> {
  const parsed = roleSchema.safeParse(role);
  if (!parsed.success) return { success: false, reason: "invalid" };
  const authUser = await getAuthUser();
  if (
    !authUser ||
    authUser.id !== accountId ||
    !(await isPreLaunchEligible(authUser.email))
  ) {
    return { success: false, reason: "sessionChanged" };
  }
  const [row] = await db
    .update(user)
    .set({ role: parsed.data, updatedAt: new Date() })
    .where(and(eq(user.id, authUser.id), eq(user.onboardingCompleted, false)))
    .returning({ id: user.id });
  return row
    ? { success: true }
    : { success: false, reason: "alreadyCompleted" };
}

export async function completeOnboarding(
  accountId: string,
  role: UserRole,
  answers?: SurveyData,
): Promise<Result> {
  if (!roleSchema.safeParse(role).success)
    return { success: false, reason: "invalid" };
  const survey = surveySchema.optional().safeParse(answers);
  if (!survey.success || (survey.data && survey.data.role !== role))
    return { success: false, reason: "invalid" };
  const authUser = await getAuthUser();
  if (
    !authUser ||
    authUser.id !== accountId ||
    !(await isPreLaunchEligible(authUser.email))
  ) {
    return { success: false, reason: "sessionChanged" };
  }
  const data = survey.data;
  return db.transaction(async (tx): Promise<Result> => {
    const [changed] = await tx
      .update(user)
      .set({ onboardingCompleted: true, updatedAt: new Date() })
      .where(
        and(
          eq(user.id, authUser.id),
          eq(user.role, role),
          eq(user.onboardingCompleted, false),
        ),
      )
      .returning({ id: user.id });
    if (!changed) {
      // A lost response or another tab can race a retry. Only acknowledge
      // the original decision, without returning any answers to the client.
      const [existing] = await tx
        .select({
          done: user.onboardingCompleted,
          role: user.role,
          fields: profile.customFields,
        })
        .from(user)
        .leftJoin(profile, eq(user.id, profile.userId))
        .where(eq(user.id, authUser.id));
      if (!existing) return { success: false, reason: "sessionChanged" };
      if (!existing.done) return { success: false, reason: "roleChanged" };
      const saved = existing.fields?.survey_v1;
      if (existing.role === role) {
        if (!data && !saved) return { success: true };
        if (data && saved && typeof saved === "object") {
          const previous = saved as Record<string, unknown>;
          if (
            previous.role === role &&
            previous.context === data.context &&
            previous.managementIntent === data.managementIntent &&
            JSON.stringify(previous.intentions) ===
              JSON.stringify(data.intentions) &&
            previous.nationalityProvided === Boolean(data.nationality) &&
            (!data.nationality ||
              existing.fields?.nationality === data.nationality)
          )
            return { success: true };
        }
      }
      return {
        success: false,
        reason: saved ? "alreadySaved" : "alreadySkipped",
      };
    }
    if (!data) return { success: true };
    const { nationality, ...answers } = data;
    const customFields = {
      survey_v1: {
        ...answers,
        nationalityProvided: Boolean(nationality),
        completedAt: new Date().toISOString(),
      },
      ...(nationality ? { nationality } : {}),
    };
    await tx
      .insert(profile)
      .values({
        userId: authUser.id,
        role,
        name: authUser.name,
        completed: false,
        customFields,
      })
      .onConflictDoUpdate({
        target: profile.userId,
        set: {
          role,
          customFields: sql`coalesce(${profile.customFields}, '{}'::jsonb) || ${JSON.stringify(customFields)}::jsonb`,
        },
      });
    return { success: true };
  });
}
