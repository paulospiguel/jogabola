import { readFileSync } from "node:fs";
import { createTranslator } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  sendMail: vi.fn(),
  storedLocale: vi.fn(),
  requestLocale: "en",
  attendees: [] as unknown[],
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: mocks.requestLocale }) }),
}));
vi.mock("@/lib/recipient-locale", () => ({
  recipientLocale: mocks.storedLocale,
}));
vi.mock("@/db/queries/team-membership-invitations", () => ({
  createMembershipInvitation: async () => ({
    success: true,
    data: {
      id: "i1",
      token: "tok",
      teamName: "Galos",
      email: "ana@example.test",
      joinRoster: false,
    },
  }),
}));
vi.mock("@/lib/notifications", () => ({ sendNotification: vi.fn() }));
vi.mock("@/db/client", () => ({
  db: {
    query: {
      matchSessions: {
        findFirst: async () => ({
          id: 1,
          title: "Treino",
          startsAt: new Date(Date.now() + 72 * 3_600_000),
          location: "Campo",
          capacity: 10,
          shareToken: "ref",
          rosterOnly: false,
        }),
      },
      notifications: { findFirst: async () => undefined },
    },
    select: () => ({
      from: () => ({
        innerJoin: () => ({ where: async () => mocks.attendees }),
      }),
    }),
  },
}));
vi.hoisted(() => {
  process.env.SMTP_HOST = "localhost";
  delete process.env.RESEND_API_KEY;
});
vi.mock("nodemailer", () => ({
  default: { createTransport: () => ({ sendMail: mocks.sendMail }) },
}));

import { sendEventReminderCron } from "../cron-reminders";
import { sendAuthOtp } from "../email";
import { sendTeamInvitation } from "../send-team-invitation";

type Input = Parameters<typeof sendTeamInvitation>[1];
const invite = () =>
  sendTeamInvitation("owner", {
    kind: "roster",
    name: "Ana",
  } as unknown as Input);

describe("language of each recipient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    mocks.sendMail.mockResolvedValue({ messageId: "m" });
  });

  it("invites in the language saved by the person invited", async () => {
    mocks.storedLocale.mockResolvedValue("fr");
    await invite();
    const [mail] = mocks.sendMail.mock.calls[0];
    expect(mail.subject).toBe("Invitation de Galos");
    expect(mail.html).toContain('lang="fr"');
    expect(mail.html).toContain("/team-invitations/tok");
  });

  it("invites a person without an account in the request language", async () => {
    mocks.storedLocale.mockResolvedValue(undefined);
    await invite();
    expect(mocks.sendMail.mock.calls[0][0].subject).toBe("Invitation to Galos");
  });

  it("sends a code in the request language", async () => {
    await sendAuthOtp("ana@example.test", "482913");
    expect(mocks.sendMail.mock.calls[0][0].subject).toBe(
      "482913 — JogaBola sign-in code",
    );
  });

  it("reminds each player in their own language, whatever the request", async () => {
    mocks.attendees = ["pt", "es", "fr"].map(locale => ({
      playerId: locale,
      playerName: "Ana",
      playerEmail: `${locale}@example.test`,
      guestEmail: null,
      locale,
    }));
    await sendEventReminderCron(1);
    expect(mocks.sendMail.mock.calls.map(([mail]) => mail.subject)).toEqual([
      "🏆 Lembrete: Treino dentro de 3 dias",
      "🏆 Recordatorio: Treino dentro de 3 días",
      "🏆 Rappel : Treino dans 3 jours",
    ]);
  });

  it("uses the singular when the match is one day away", async () => {
    for (const [locale, text] of [
      ["pt", "dentro de 1 dia"],
      ["en", "in 1 day"],
      ["es", "dentro de 1 día"],
      ["fr", "dans 1 jour"],
    ]) {
      const t = createTranslator({
        locale,
        messages: JSON.parse(
          readFileSync(`src/locales/${locale}.json`, "utf8"),
        ),
      });
      expect(t("emails.reminder.subjectDays", { event: "X", days: 1 })).toMatch(
        new RegExp(`${text}$`, "u"),
      );
    }
  });
});
