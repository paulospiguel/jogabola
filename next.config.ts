import bundleAnalyzer from "@next/bundle-analyzer";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

function getPublicBucketImages(): NonNullable<
  NextConfig["images"]
>["remotePatterns"] {
  const value = process.env.R2_PUBLIC_URL?.trim();
  if (!value) return [];

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return [];
    const path = url.pathname.replace(/\/+$/, "");
    return ["avatars", "event-covers", "team-logos"].map(prefix => ({
      protocol: "https",
      hostname: url.hostname,
      port: url.port,
      pathname: `${path}/${prefix}/**`,
      search: "",
    }));
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  agentRules: false,
  logging: {
    serverFunctions: false,
    incomingRequests: false,
  },
  serverExternalPackages: ["postgres"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      ...(getPublicBucketImages() ?? []),
    ],
    maximumRedirects: 0,
  },

  experimental: {
    agentUpgrade: false,
    serverActions: { bodySizeLimit: "3mb" },
  },

  turbopack: {
    resolveExtensions: [".mdx", ".tsx", ".ts", ".jsx", ".js", ".mjs", ".json"],
    rules: {
      // "*.svg": {
      //   loaders: ["@svgr/webpack"],
      //   as: "*.js",
      // },
    },
  },

  skipTrailingSlashRedirect: true,

  allowedDevOrigins: ["127.0.0.1", "192.168.1.152"],

  async redirects() {
    // Preserve shared links and QR codes, including the encoded result query.
    return [
      { source: "/ia", destination: "/ai-secretary" },
      { source: "/ai", destination: "/ai-secretary" },
      { source: "/j/:handle", destination: "/players/:handle" },
      { source: "/equipas/:slug", destination: "/teams/:slug" },
      // Resolve the legacy calendar URL before streaming the protected layout.
      { source: "/arena/calendar", destination: "/arena/events?view=calendar" },
      { source: "/timer/jogo/:id", destination: "/timer/match/:id" },
      { source: "/timer/resultado", destination: "/timer/result" },
      {
        source: "/timer/tournament/resultado",
        destination: "/timer/tournament/result",
      },
      { source: "/sistema-visual", destination: "/design-system" },
      {
        source: "/sistema-visual/cartao",
        destination: "/design-system/player-card",
      },
    ].map(route => ({ ...route, permanent: true }));
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Map tiles require a referrer. Other sites get the origin only,
          // so share and invitation tokens in the path stay private.
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          ...(process.env.NODE_ENV === "production"
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000",
                },
              ]
            : []),
        ],
      },
    ];
  },
};

export default withBundleAnalyzer(withNextIntl(nextConfig));
