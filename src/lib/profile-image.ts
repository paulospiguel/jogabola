import { isSafeProfileImageInput } from "@/schemas/profile.schema";

const TRUSTED_OAUTH_IMAGE_HOSTS = new Set([
  "lh3.googleusercontent.com",
  "avatars.githubusercontent.com",
]);

function isTrustedOAuthImageHost(hostname: string): boolean {
  return (
    TRUSTED_OAUTH_IMAGE_HOSTS.has(hostname) ||
    hostname.endsWith(".googleusercontent.com")
  );
}

/**
 * Validates profile image inputs on the server, restricting external HTTPS
 * URLs to trusted OAuth image hosts or the caller's own R2 avatar path.
 */
export function isAllowedServerProfileImage(
  image: string | null | undefined,
  currentImage: string | null,
  userId: string,
): boolean {
  if (image == null) return true;
  if (currentImage !== null && image === currentImage) return true;
  if (!isSafeProfileImageInput(image)) return false;

  if (image.startsWith("/avatars/")) {
    return true;
  }

  if (image.startsWith("https://")) {
    let parsed: URL;
    try {
      parsed = new URL(image);
    } catch {
      return false;
    }

    if (isTrustedOAuthImageHost(parsed.hostname)) {
      return true;
    }

    if (!userId) return false;

    const r2PublicUrl = process.env.R2_PUBLIC_URL?.trim();
    if (!r2PublicUrl) return false;
    try {
      const r2Url = new URL(r2PublicUrl);
      const r2BasePath = r2Url.pathname.replace(/\/+$/, "");
      const expectedPrefix = `${r2BasePath}/avatars/${userId}/`;
      return (
        parsed.origin === r2Url.origin &&
        parsed.pathname.startsWith(expectedPrefix)
      );
    } catch {
      return false;
    }
  }

  if (image.startsWith("data:image/")) {
    const r2Configured = Boolean(process.env.R2_PUBLIC_URL?.trim());
    return process.env.NODE_ENV !== "production" || !r2Configured;
  }

  return false;
}
