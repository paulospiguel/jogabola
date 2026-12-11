import { calculateAgeFromBirthDate } from "@/lib/profile-details";

export const PUBLIC_PROFILE_MIN_AGE = 18;
export const MAX_CAREER_ENTRIES = 20;
export const CAREER_MIN_YEAR = 1950;

const HANDLE_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/;
const INSTAGRAM_PATTERN = /^[a-z0-9._]{1,30}$/;

export function isValidHandle(handle: string): boolean {
  return HANDLE_PATTERN.test(handle);
}

/** Suggests a handle from a display name; always satisfies `isValidHandle`. */
export function suggestHandle(name: string, userId: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24)
    .replace(/-+$/, "");
  const suffix = userId
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(-4);
  return [slug || "jogador", suffix || "jb"].join("-");
}

/**
 * Accepts `name`, `@name` or a profile URL. Returns the bare handle,
 * `""` for empty input, or null when it is not an Instagram username.
 */
export function normalizeInstagram(input: string): string | null {
  const value = input
    .trim()
    .toLowerCase()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");
  if (!value) return "";
  return INSTAGRAM_PATTERN.test(value) ? value : null;
}

export type PublishBlocker = "BIRTH_DATE_REQUIRED" | "UNDERAGE";

export function getPublishBlocker(
  birthDate: string | null | undefined,
): PublishBlocker | null {
  const age = calculateAgeFromBirthDate(birthDate);
  if (age === null) return "BIRTH_DATE_REQUIRED";
  return age < PUBLIC_PROFILE_MIN_AGE ? "UNDERAGE" : null;
}
