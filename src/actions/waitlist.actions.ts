"use server";

import { z } from "zod";
import { WAITLIST_PLANS } from "@/constants/plans";
import { addToWaitlist } from "@/lib/notion";
import { classifyErrorSafely } from "@/lib/safe-error";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  plan: z.enum(WAITLIST_PLANS).optional(),
});

// eslint-disable-next-line server-auth-actions
// eslint-disable-next-line react-doctor/server-auth-actions
export async function joinWaitlist(input: unknown) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.flatten().fieldErrors };
  }

  const { name, email, plan } = parsed.data;

  try {
    await addToWaitlist(name, email, plan);
    return { success: true };
  } catch (err) {
    console.error("waitlist_join_failed", classifyErrorSafely(err));
    return { success: false, error: "An error occurred. Please try again." };
  }
}
