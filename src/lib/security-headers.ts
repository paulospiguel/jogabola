/**
 * Static security headers and image hosts, used by next.config.ts.
 *
 * The Content-Security-Policy is not here: src/proxy.ts sends it with a nonce
 * per request. A second policy would add to the first and block more than
 * either of them intends.
 */

interface SecurityHeader {
  key: string;
  value: string;
}

export function buildSecurityHeaders({
  isDev = false,
}: {
  isDev?: boolean;
} = {}): SecurityHeader[] {
  return [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Map tiles require a referrer. Other sites get the origin only, so share
    // and invitation tokens in the path stay private.
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()",
    },
    ...(isDev
      ? []
      : [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ]),
  ];
}

/** Public folders of the bucket. Payment proofs never go through the optimizer. */
const PUBLIC_IMAGE_FOLDERS = ["avatars", "event-covers", "team-logos"];

/** Remote images that the Next.js optimizer may fetch. */
export function buildImageRemotePatterns(r2PublicUrl?: string) {
  const avatars = [
    { protocol: "https" as const, hostname: "lh3.googleusercontent.com" },
    { protocol: "https" as const, hostname: "avatars.githubusercontent.com" },
  ];
  const url = URL.parse(r2PublicUrl?.trim() ?? "");
  if (url?.protocol !== "https:" || url.username || url.password)
    return avatars;

  const path = url.pathname.replace(/\/+$/, "");
  return [
    ...avatars,
    ...PUBLIC_IMAGE_FOLDERS.map(folder => ({
      protocol: "https" as const,
      hostname: url.hostname,
      port: url.port,
      pathname: `${path}/${folder}/**`,
      search: "",
    })),
  ];
}
