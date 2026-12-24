import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "@/locales/en.json";
import es from "@/locales/es.json";
import fr from "@/locales/fr.json";
import pt from "@/locales/pt.json";
import { eventNotificationParams, notificationText } from "./notification-text";

const messages = { pt, en, es, fr };
const params = {
  ...eventNotificationParams({
    title: "Final <b>5 {x}",
    startsAt: new Date("2027-01-02T11:00:00Z"),
    location: "Campo 1",
  }),
  name: "Ana",
};
const types = [
  "attendance_confirmed",
  "attendance_refused",
  "attendance_reserve",
  "attendance_reserve_promoted",
  "callup_invitation",
  "callup_reminder",
  "callup_changed",
  "callup_cancelled",
  "event_cancelled",
  "event_reminder_24h",
  "payment_deadline_reminder",
  "payment_validation_required",
  "fine_waived",
];
const stored = { title: "Guardado", message: "Texto guardado" };

function render(
  locale: keyof typeof messages,
  notification: { type: string; metadata?: unknown },
) {
  const t = createTranslator({
    locale,
    messages: messages[locale] as Record<string, unknown>,
    onError: error => {
      throw error;
    },
  });
  return notificationText({ ...stored, ...notification }, t as never, locale);
}

describe("notificationText", () => {
  it.each(types)("writes %s in each language", type => {
    const texts = (["pt", "en", "es", "fr"] as const).map(locale =>
      render(locale, { type, metadata: { eventId: 1, params } }),
    );
    for (const text of texts) {
      expect(text.title).not.toBe(stored.title);
      expect(`${text.title} ${text.message}`).toContain(params.title);
    }
    expect(new Set(texts.map(text => text.message)).size).toBe(4);
  });

  it("dates the event in Lisbon time and in the reader's language", () => {
    const { message } = render("en", {
      type: "callup_changed",
      metadata: { params },
    });
    expect(message).toContain("Saturday");
    expect(message).toContain("11:00 · Campo 1");
  });

  it("names an unknown athlete generically", () => {
    expect(
      render("en", {
        type: "attendance_confirmed",
        metadata: { params: { ...params, name: null } },
      }).message,
    ).toMatch(/^A player /);
  });

  it.each([
    ["no metadata", { type: "callup_invitation" }],
    ["legacy metadata", { type: "callup_changed", metadata: { eventId: 1 } }],
    ["unknown type", { type: "other", metadata: { params } }],
    ["inherited name", { type: "constructor", metadata: { params } }],
    [
      "broken date",
      {
        type: "callup_changed",
        metadata: { params: { ...params, startsAt: "x" } },
      },
    ],
    [
      "wrong param type",
      { type: "attendance_confirmed", metadata: { params: { title: 3 } } },
    ],
  ])("keeps the stored text with %s", (_, notification) => {
    expect(render("en", notification)).toEqual(stored);
  });
});
