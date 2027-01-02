import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

function storageOrigin(value: string | undefined) {
  if (!value?.trim()) return [];
  try {
    const { origin, protocol } = new URL(value.trim());
    return protocol === "https:" || process.env.NODE_ENV === "development"
      ? [origin]
      : [];
  } catch {
    return [];
  }
}

function contentSecurityPolicy(nonce: string) {
  const development = process.env.NODE_ENV === "development";
  const scriptSources = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    ...(development ? ["'unsafe-eval'"] : []),
  ];
  const connectSources = [
    "'self'",
    "https://*.ably.io",
    "https://*.ably-realtime.com",
    "wss://*.ably.io",
    "wss://*.ably-realtime.com",
    // Statsig: configuration, events and registry each use their own domain.
    "https://statsigapi.net",
    "https://*.statsigapi.net",
    "https://*.statsigcdn.com",
    "https://featureassets.org",
    "https://prodregistryv2.org",
    // Sentry: error reports, when a DSN is set.
    "https://*.sentry.io",
    "https://nominatim.openstreetmap.org",
    // Sharing a player card reads its photo with fetch.
    "https://*.googleusercontent.com",
    "https://avatars.githubusercontent.com",
    ...storageOrigin(process.env.R2_PUBLIC_URL),
    ...storageOrigin(process.env.R2_ENDPOINT),
    ...(development ? ["ws:"] : []),
  ];

  return [
    "default-src 'self'",
    `script-src ${scriptSources.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    `connect-src ${connectSources.join(" ")}`,
    "object-src 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join("; ");
}

export default function proxy(request: NextRequest) {
  const nonce = randomBytes(16).toString("base64");
  const policy = contentSecurityPolicy(nonce);
  const headers = new Headers(request.headers);
  headers.set("x-csp-nonce", nonce);
  // Next uses the request's policy to attach the nonce to framework scripts.
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
