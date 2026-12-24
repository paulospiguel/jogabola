"use server";

import { cookies } from "next/headers";
import { type Locale, locales } from "@/i18n/configs";
import { classifyErrorSafely } from "@/lib/safe-error";
import type { ActionResult } from "@/types/common";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
// eslint-disable-next-line server-auth-actions
// eslint-disable-next-line react-doctor/server-auth-actions
export async function setLocale(
  input: unknown,
): Promise<ActionResult<{ locale: Locale }>> {
  if (typeof input !== "string" || !locales.includes(input as Locale)) {
    return { success: false, error: { code: "VALIDATION_INVALID_LOCALE" } };
  }

  const locale = input as Locale;
  const cookieStore = await cookies();

  cookieStore.set("NEXT_LOCALE", locale, {
    path: "/",
    maxAge: 31_536_000,
    sameSite: "lax",
  });

  // Emails and reminders use the saved language. The cookie already changed the
  // page, so a failed write must not undo the choice. The account modules load
  // here because every public page includes this action.
  try {
    const { saveUserLocale } = await import("@/lib/user-locale");
    await saveUserLocale(locale);
  } catch (error) {
    console.error("[locale] save failed", classifyErrorSafely(error));
  }

  return { success: true, data: { locale } };
}
