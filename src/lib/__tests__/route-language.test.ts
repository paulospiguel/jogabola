import { unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";

describe("English public URLs", () => {
  it.each([
    ["/ia", "/ai-secretary"],
    ["/ai", "/ai-secretary"],
    ["/j/tiago-rocha", "/players/tiago-rocha"],
    ["/equipas/os-lobos", "/teams/os-lobos"],
    ["/timer/jogo/42", "/timer/match/42"],
    ["/timer/resultado", "/timer/result"],
    ["/timer/tournament/resultado", "/timer/tournament/result"],
    ["/sistema-visual", "/design-system"],
    ["/sistema-visual/cartao", "/design-system/player-card"],
  ])("preserves shared links from %s to %s", async (legacy, canonical) => {
    const url = new URL(legacy, "https://example.test");
    url.searchParams.set("d", "a+b/c=");
    url.searchParams.set("tournament", "42");
    const response = await unstable_getResponseFromNextConfig({
      url: url.href,
      nextConfig,
    });
    expect(response.status).toBe(308);
    url.pathname = canonical;
    expect(response.headers.get("location")).toBe(url.href);
  });
});
