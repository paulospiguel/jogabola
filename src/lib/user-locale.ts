import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { user } from "@/db/schema";
import type { Locale } from "@/i18n/configs";
import { getAuthUser } from "@/lib/action-helpers";

/** Saves the language of the signed-in person. Does nothing without a session. */
export async function saveUserLocale(locale: Locale) {
  const authUser = await getAuthUser();
  if (!authUser) return;
  await db.update(user).set({ locale }).where(eq(user.id, authUser.id));
}
