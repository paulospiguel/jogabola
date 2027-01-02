type Env = Record<string, string | undefined>;

/**
 * Platform admins are named in `PLATFORM_ADMIN_EMAILS` (comma separated). This
 * is separate from club roles: a club owner has no platform-wide powers.
 */
export function isPlatformAdminEmail(
  email: string | null | undefined,
  env: Env = process.env,
): boolean {
  if (!email) return false;
  const admins = (env.PLATFORM_ADMIN_EMAILS ?? "")
    .split(",")
    .map(item => item.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.trim().toLowerCase());
}
