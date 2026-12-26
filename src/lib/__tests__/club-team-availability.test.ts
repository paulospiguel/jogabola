import { describe, expect, it } from "vitest";
import { eventChatState } from "@/lib/features";
import en from "@/locales/en.json";
import es from "@/locales/es.json";
import fr from "@/locales/fr.json";
import pt from "@/locales/pt.json";

describe.each(
  Object.entries({ pt, en, es, fr }),
)("club and team availability in %s", (_, messages) => {
  it("does not promise event chat as part of the public offer", () => {
    expect(messages.touchline.game).not.toMatch(
      /\bchat\b|discut\w* par événement/iu,
    );
  });

  it("keeps the free offer tied to team, player and event limits", () => {
    const limits = messages.insideGame.limits.match(/\{\w+\}/g);
    expect(limits?.sort()).toEqual(["{events}", "{players}", "{teams}"]);
  });
});

describe("event chat visibility", () => {
  it.each([
    [false, true, true, "hidden"],
    [false, false, true, "hidden"],
    [true, false, false, "hidden"],
    [true, false, true, "locked"],
    [true, true, false, "available"],
  ] as const)("enabled=%s eligible=%s teaser=%s yields %s", (enabled, eligible, teaser, state) => {
    expect(eventChatState({ eligible, teaser, enabled })).toBe(state);
  });

  it("keeps existing chat for authorised participants", () => {
    expect(eventChatState({ eligible: true, teaser: false })).toBe("available");
  });
});
