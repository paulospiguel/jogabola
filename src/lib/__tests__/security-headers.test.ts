import { describe, expect, it } from "vitest";
import {
  buildImageRemotePatterns,
  buildSecurityHeaders,
} from "../security-headers";

describe("security headers", () => {
  it("sends HSTS only in production", () => {
    const has = (isDev: boolean) =>
      buildSecurityHeaders({ isDev }).some(
        header => header.key === "Strict-Transport-Security",
      );
    expect(has(false)).toBe(true);
    expect(has(true)).toBe(false);
  });

  it("leaves the content policy to the proxy, which adds the nonce", () => {
    expect(
      buildSecurityHeaders().filter(header =>
        header.key.startsWith("Content-Security-Policy"),
      ),
    ).toEqual([]);
  });

  it("limits the image optimizer to avatars and public bucket folders", () => {
    const patterns = buildImageRemotePatterns("https://cdn.jogabola.pt/media/");
    expect(patterns.slice(2).map(p => "pathname" in p && p.pathname)).toEqual([
      "/media/avatars/**",
      "/media/event-covers/**",
      "/media/team-logos/**",
    ]);
  });

  it.each([
    undefined,
    "http://evil.test",
    "not a url",
    "https://a:b@cdn.test",
  ])("ignores the bucket address %s", value => {
    expect(buildImageRemotePatterns(value).map(p => p.hostname)).toEqual([
      "lh3.googleusercontent.com",
      "avatars.githubusercontent.com",
    ]);
  });
});
