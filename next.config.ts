import bundleAnalyzer from "@next/bundle-analyzer";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import {
  buildImageRemotePatterns,
  buildSecurityHeaders,
} from "./src/lib/security-headers";

const withNextIntl = createNextIntlPlugin();

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const securityOptions = {
  isDev: process.env.NODE_ENV !== "production",
  cspMode: process.env.CSP_MODE,
  r2PublicUrl: process.env.R2_PUBLIC_URL,
  r2Endpoint: process.env.R2_ENDPOINT,
};

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  serverExternalPackages: ["postgres"],
  images: {
    // Apenas o R2 configurado e os avatares do Google (antes: qualquer host).
    remotePatterns: buildImageRemotePatterns(securityOptions),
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
        headers: buildSecurityHeaders(securityOptions),
      },
    ];
  },
};

export default withBundleAnalyzer(withNextIntl(nextConfig));
