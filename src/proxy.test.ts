import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import proxy from "./proxy";

function directives() {
  const response = proxy(new NextRequest("https://jogabola.app/"));
  const policy = response.headers.get("Content-Security-Policy") ?? "";
  return new Map(
    policy.split("; ").map(entry => {
      const [name, ...sources] = entry.split(" ");
      return [name, sources] as const;
    }),
  );
}

describe("content security policy", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("R2_ENDPOINT", "https://account.r2.example.test/bucket");
    vi.stubEnv("R2_PUBLIC_URL", "https://cdn.example.test/public");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("uses a new nonce per request and no inline or eval scripts", () => {
    const first = directives().get("script-src") ?? [];
    const second = directives().get("script-src") ?? [];
    expect(first.find(source => source.startsWith("'nonce-"))).not.toBe(
      second.find(source => source.startsWith("'nonce-")),
    );
    expect(first).not.toContain("'unsafe-inline'");
    expect(first).not.toContain("'unsafe-eval'");
  });

  it("allows the analytics and storage hosts that the browser calls", () => {
    const connect = directives().get("connect-src");
    for (const origin of [
      "https://featureassets.org",
      "https://prodregistryv2.org",
      "https://statsigapi.net",
      "https://*.sentry.io",
      "https://account.r2.example.test",
      "https://cdn.example.test",
    ]) {
      expect(connect).toContain(origin);
    }
    expect(connect).not.toContain("https:");
    expect(connect).not.toContain("ws:");
  });

  it("ignores an invalid storage address", () => {
    vi.stubEnv("R2_ENDPOINT", "not a url");
    vi.stubEnv("R2_PUBLIC_URL", "http://cdn.example.test");
    const connect = directives().get("connect-src")?.join(" ") ?? "";
    expect(connect).not.toContain("not a url");
    expect(connect).not.toContain("cdn.example.test");
  });
});
