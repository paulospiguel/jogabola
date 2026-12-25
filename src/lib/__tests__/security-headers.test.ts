import { describe, expect, it } from "vitest";
import {
  buildContentSecurityPolicy,
  buildImageRemotePatterns,
  buildSecurityHeaders,
} from "../security-headers";

const r2 = {
  r2PublicUrl: "https://cdn.jogabola.pt",
  r2Endpoint: "https://abc.r2.cloudflarestorage.com",
};

describe("security headers", () => {
  it("por omissão só a CSP restrita é obrigatória e a completa é Report-Only", () => {
    const headers = buildSecurityHeaders(r2);
    const enforced = headers.filter(h => h.key === "Content-Security-Policy");
    expect(enforced).toHaveLength(1);
    expect(enforced[0]?.value).toContain("frame-ancestors 'none'");
    expect(enforced[0]?.value).not.toContain("script-src");
    expect(
      headers.some(h => h.key === "Content-Security-Policy-Report-Only"),
    ).toBe(true);
  });

  it("CSP_MODE=enforce torna a CSP completa obrigatória", () => {
    const headers = buildSecurityHeaders({ ...r2, cspMode: "enforce" });
    expect(
      headers.some(h => h.key === "Content-Security-Policy-Report-Only"),
    ).toBe(false);
    expect(
      headers.filter(h => h.key === "Content-Security-Policy"),
    ).toHaveLength(2);
  });

  it("inclui HSTS só em produção", () => {
    const has = (isDev: boolean) =>
      buildSecurityHeaders({ isDev }).some(
        h => h.key === "Strict-Transport-Security",
      );
    expect(has(false)).toBe(true);
    expect(has(true)).toBe(false);
  });

  it("permite Ably, Statsig, R2 e Sentry e não permite scripts externos", () => {
    const csp = buildContentSecurityPolicy(r2);
    expect(csp).toContain("wss://*.ably.io");
    expect(csp).toContain("https://*.statsigapi.net");
    expect(csp).toContain("https://cdn.jogabola.pt");
    expect(csp).toContain("https://abc.r2.cloudflarestorage.com");
    expect(csp).toContain("sentry.io");
    expect(csp).toMatch(/script-src 'self' 'unsafe-inline'(?!.*unsafe-eval)/);
  });

  it("ignora URLs R2 inválidas ou http", () => {
    const csp = buildContentSecurityPolicy({
      r2PublicUrl: "http://evil.test",
      r2Endpoint: "lixo",
    });
    expect(csp).not.toContain("evil.test");
  });

  it("limita o otimizador de imagens aos hosts conhecidos", () => {
    expect(buildImageRemotePatterns(r2).map(p => p.hostname)).toEqual([
      "lh3.googleusercontent.com",
      "cdn.jogabola.pt",
      "abc.r2.cloudflarestorage.com",
    ]);
    expect(buildImageRemotePatterns({}).map(p => p.hostname)).toEqual([
      "lh3.googleusercontent.com",
    ]);
  });
});
