import { describe, expect, it } from "vitest";
import { getSafeRedirectPath, redirectDestination } from "@/lib/safe-redirect";
import { eventAuthHref } from "./event-auth-href";

describe("event invitation authentication", () => {
  const invite = { eventId: 42, eventSlug: "quinta-feira-tapada" };

  it.each([
    "login",
    "register",
  ] as const)("returns to the same invitation after %s", mode => {
    const url = new URL(
      eventAuthHref({ ...invite, mode }),
      "https://example.org",
    );
    expect(url.pathname).toBe("/auth");
    expect(url.searchParams.get("mode")).toBe(
      mode === "register" ? mode : null,
    );
    const destination = getSafeRedirectPath(url.searchParams.get("next"));
    expect(destination).toBe("/event/quinta-feira-tapada");
    expect(redirectDestination(destination)).toBe("event");
    expect(url.searchParams.has("email")).toBe(false);
  });

  it.each([
    null,
    "",
    "../arena",
    "abc?token=private",
    "x&next=//other.test",
  ])("falls back to the event ID for slug %s", eventSlug => {
    const url = new URL(
      eventAuthHref({ eventId: 42, eventSlug, mode: "register" }),
      "https://example.org",
    );
    expect(url.searchParams.getAll("next")).toEqual(["/event/42"]);
  });

  it("keeps the existing post-confirmation guest email separate from the destination", () => {
    const email = "guest+invite@example.org";
    const url = new URL(
      eventAuthHref({ ...invite, mode: "register", email }),
      "https://example.org",
    );
    expect(url.searchParams.get("email")).toBe(email);
    expect(url.searchParams.get("next")).toBe("/event/quinta-feira-tapada");
  });
});
