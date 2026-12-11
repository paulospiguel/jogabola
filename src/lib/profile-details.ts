import {
  type AvatarConfig,
  sanitizeAvatarConfig,
} from "@/components/avatar3d/avatar-config";
import { PREFERRED_FEET, type PreferredFoot } from "@/schemas/profile.schema";

export interface AthleteProfileDetails {
  phone?: string | null;
  bio?: string | null;
  nationality?: string | null;
  birthDate?: string | null;
  preferredFoot?: PreferredFoot | null;
  shirtNumber?: number | null;
  avatarConfig?: AvatarConfig | null;
}

export const PROFILE_COUNTRY_CODES = [
  "pt",
  "br",
  "ao",
  "cv",
  "mz",
  "es",
  "fr",
  "gb",
  "de",
  "it",
  "nl",
  "be",
  "ch",
  "us",
  "ar",
  "uy",
  "co",
] as const;

export function extractAthleteProfileDetails(
  customFields: Record<string, unknown> | null | undefined,
): AthleteProfileDetails {
  if (!customFields || typeof customFields !== "object") {
    return {};
  }

  const rawFoot = customFields.preferredFoot;
  const preferredFoot =
    typeof rawFoot === "string" &&
    (PREFERRED_FEET as readonly string[]).includes(rawFoot)
      ? (rawFoot as PreferredFoot)
      : null;

  const rawShirt = customFields.shirtNumber;
  const shirtNumber =
    typeof rawShirt === "number" &&
    Number.isInteger(rawShirt) &&
    rawShirt >= 1 &&
    rawShirt <= 99
      ? rawShirt
      : null;

  const rawNationality = customFields.nationality;
  const nationality =
    typeof rawNationality === "string" && /^[a-zA-Z]{2}$/.test(rawNationality)
      ? rawNationality.toLowerCase()
      : null;

  const rawBirthDate = customFields.birthDate;
  const birthDate =
    typeof rawBirthDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawBirthDate)
      ? rawBirthDate
      : null;

  const avatarConfig = sanitizeAvatarConfig(customFields.avatarConfig);

  return {
    phone: typeof customFields.phone === "string" ? customFields.phone : null,
    bio: typeof customFields.bio === "string" ? customFields.bio : null,
    nationality,
    birthDate,
    preferredFoot,
    shirtNumber,
    avatarConfig,
  };
}

export function calculateAgeFromBirthDate(
  birthDate: string | null | undefined,
): number | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    return null;
  }

  const [y, m, d] = birthDate.split("-").map(Number);
  if (!y || !m || !d) return null;

  const today = new Date();
  let age = today.getFullYear() - y;
  const monthDiff = today.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) {
    age -= 1;
  }

  if (age < 5 || age > 110) return null;
  return age;
}

export function getRegionDisplayName(code: string, locale: string): string {
  const upper = code.trim().toUpperCase();
  try {
    const formatter = new Intl.DisplayNames([locale], { type: "region" });
    return formatter.of(upper) ?? upper;
  } catch {
    return upper;
  }
}
