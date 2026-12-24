/**
 * Cabeçalhos de segurança HTTP aplicados a todas as rotas (ver next.config.ts).
 *
 * A CSP completa é publicada em modo Report-Only por omissão, para validar em
 * produção sem partir o login, o Ably, o Statsig, as imagens ou o simulador 3D.
 * Para a tornar obrigatória, define CSP_MODE=enforce e faz novo deploy.
 * As diretivas que não dependem de origens externas (object-src, base-uri,
 * form-action, frame-ancestors) são sempre obrigatórias.
 */

export interface SecurityHeader {
  key: string;
  value: string;
}

export interface SecurityHeaderOptions {
  isDev?: boolean;
  /** Valor de CSP_MODE: "enforce" torna a CSP completa obrigatória. */
  cspMode?: string;
  /** Valores de R2_PUBLIC_URL e R2_ENDPOINT, quando configurados. */
  r2PublicUrl?: string;
  r2Endpoint?: string;
}

function originOf(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

/** Origens externas que a aplicação usa hoje (verificado no código). */
const ABLY = [
  "https://*.ably.io",
  "wss://*.ably.io",
  "https://*.ably-realtime.com",
  "wss://*.ably-realtime.com",
];
const STATSIG = [
  "https://*.statsig.com",
  "https://*.statsigapi.net",
  "https://*.featuregates.org",
  "https://*.prodregistryv2.org",
  "https://*.featureassets.org",
  "https://*.statsigcdn.com",
];
const SENTRY = [
  "https://*.sentry.io",
  "https://*.ingest.sentry.io",
  "https://*.ingest.de.sentry.io",
];
const GEOCODING = ["https://nominatim.openstreetmap.org"];
const MAP_TILES = [
  "https://tile.openstreetmap.org",
  "https://*.tile.openstreetmap.org",
];
const GOOGLE_AVATARS = ["https://lh3.googleusercontent.com"];

function unique(values: Array<string | null>): string[] {
  return [...new Set(values.filter((v): v is string => Boolean(v)))];
}

export function buildContentSecurityPolicy(
  options: SecurityHeaderOptions = {},
): string {
  const r2Public = originOf(options.r2PublicUrl);
  const r2Endpoint = originOf(options.r2Endpoint);
  // Upload por URL pré-assinada vai para o endpoint do R2 (PUT).
  const r2 = unique([r2Public, r2Endpoint]);

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // 'unsafe-inline' é necessário para os scripts inline do Next.js sem nonce.
    // Migrar para nonces é um passo seguinte (obriga renderização dinâmica).
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(options.isDev ? ["'unsafe-eval'"] : []),
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      ...r2,
      ...GOOGLE_AVATARS,
      ...MAP_TILES,
    ],
    "media-src": ["'self'", "blob:", ...r2],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      "blob:",
      ...ABLY,
      ...STATSIG,
      ...SENTRY,
      ...GEOCODING,
      ...r2,
      ...(options.isDev ? ["ws:", "http://localhost:*"] : []),
    ],
    "worker-src": ["'self'", "blob:"],
    // Pré-visualização de comprovativos em PDF (payment-proof-viewer).
    "frame-src": ["'self'", ...r2],
    "manifest-src": ["'self'"],
  };

  return [
    ...Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`),
    ...alwaysEnforced(),
  ].join("; ");
}

function alwaysEnforced(): string[] {
  return [
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
}

export function buildSecurityHeaders(
  options: SecurityHeaderOptions = {},
): SecurityHeader[] {
  const enforce = options.cspMode === "enforce";
  const headers: SecurityHeader[] = [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      // Câmara e microfone: o simulador e os formulários não os usam.
      value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()",
    },
    { key: "Content-Security-Policy", value: alwaysEnforced().join("; ") },
    {
      key: enforce
        ? "Content-Security-Policy"
        : "Content-Security-Policy-Report-Only",
      value: buildContentSecurityPolicy(options),
    },
  ];

  if (!options.isDev) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    });
  }
  return headers;
}

/**
 * Hostnames permitidos ao otimizador de imagens do Next.js. Antes aceitava
 * qualquer hostname https (abuso e custos).
 */
export function buildImageRemotePatterns(options: SecurityHeaderOptions = {}) {
  const hosts = new Set<string>(["lh3.googleusercontent.com"]);
  for (const value of [options.r2PublicUrl, options.r2Endpoint]) {
    const origin = originOf(value);
    if (origin) hosts.add(new URL(origin).hostname);
  }
  return [...hosts].map(hostname => ({
    protocol: "https" as const,
    hostname,
  }));
}
