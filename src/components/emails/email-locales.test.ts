import { render } from "@react-email/components";
import { createElement, type ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { type Locale, locales } from "@/i18n/configs";
import en from "@/locales/en.json";
import es from "@/locales/es.json";
import fr from "@/locales/fr.json";
import pt from "@/locales/pt.json";
import { AttendanceConfirmedEmail } from "./attendance-confirmed-email";
import { AuthOtpEmail } from "./auth-otp-email";
import { CallupEmail } from "./callup-email";
import { ClubTransferEmail } from "./club-transfer-email";
import { EventReminderEmail } from "./event-reminder-email";
import { GuestRsvpOtpEmail } from "./guest-rsvp-otp-email";
import { PaymentProofRequestEmail } from "./payment-proof-request-email";
import { PaymentReminderEmail } from "./payment-reminder-email";
import { RosterMessageEmail } from "./roster-message-email";
import { TeamInvitationEmail } from "./team-invitation-email";
import { TeamTransferEmail } from "./team-transfer-email";
import { WelcomeEmail } from "./welcome-email";

const messages: Record<string, typeof pt> = { pt, en, es, fr };
const event = {
  name: "Ana Costa",
  eventTitle: "Treino X",
  eventDate: "1/2/2027",
  eventTime: "20:00",
  eventLocation: "Campo Y",
  eventRef: "ref-1",
};
const transfer = { fromName: "Rui", expiresAt: "1/2/2027", token: "tok-1" };

type Case = [
  name: string,
  element: (locale: Locale) => ReactElement,
  /** Code, name or link that must be in the message. */
  present: string[],
  title: (m: typeof pt.emails) => string,
];

const cases: Case[] = [
  [
    "sign-in code",
    locale =>
      createElement(AuthOtpEmail, { locale, otp: "482913", email: "a@b.test" }),
    ["482913", "a@b.test", "/contact"],
    m => m.authOtp.title,
  ],
  [
    "guest PIN",
    locale =>
      createElement(GuestRsvpOtpEmail, { ...event, locale, otp: "482913" }),
    ["482913", "Treino X", "/auth"],
    m => m.guestOtp.accountTitle,
  ],
  [
    "guest PIN without event",
    locale =>
      createElement(GuestRsvpOtpEmail, { locale, name: "Ana", otp: "482913" }),
    ["482913"],
    m => m.guestOtp.body,
  ],
  ...[true, false].map(
    (isGuest): Case => [
      `attendance, guest ${isGuest}`,
      locale =>
        createElement(AttendanceConfirmedEmail, {
          ...event,
          locale,
          eventId: 7,
          isGuest,
          spotsLeft: 3,
        }),
      ["Treino X", "ref-1", "3 "],
      m => m.attendance.body,
    ],
  ),
  ...[1, 20, 72].map(
    (hoursUntil): Case => [
      `reminder ${hoursUntil}h`,
      locale =>
        createElement(EventReminderEmail, {
          ...event,
          locale,
          hoursUntil,
          confirmedCount: 5,
          totalSpots: 14,
        }),
      ["Treino X", "ref-1", "5/14"],
      m => m.reminder.cancelNote,
    ],
  ),
  [
    "payment proof",
    locale =>
      createElement(PaymentProofRequestEmail, {
        ...event,
        locale,
        amountCents: 400,
        currency: "EUR",
        paymentId: 9,
      }),
    ["Treino X", "ref-1"],
    m => m.proofRequest.section,
  ],
  ...[1, 2, 9].map(
    (deadlineHours): Case => [
      `payment reminder ${deadlineHours}h`,
      locale =>
        createElement(PaymentReminderEmail, {
          ...PaymentReminderEmail.PreviewProps,
          locale,
          deadlineHours,
        }),
      [PaymentReminderEmail.PreviewProps.eventTitle],
      m => m.paymentReminder.section,
    ],
  ),
  [
    "team transfer",
    locale =>
      createElement(TeamTransferEmail, {
        ...transfer,
        locale,
        teamName: "Galos",
      }),
    ["Rui", "Galos", "/transfer/tok-1"],
    m => m.teamTransfer.section,
  ],
  [
    "club transfer",
    locale =>
      createElement(ClubTransferEmail, {
        ...transfer,
        locale,
        clubName: "Galos",
      }),
    ["Rui", "Galos", "/club-transfer/tok-1"],
    m => m.clubTransfer.section,
  ],
  [
    "welcome",
    locale =>
      createElement(WelcomeEmail, { locale, name: "Ana", email: "a@b.test" }),
    ["Ana", "a@b.test", "/arena"],
    m => m.welcome.section,
  ],
  [
    "call-up",
    locale =>
      createElement(CallupEmail, {
        locale,
        title: "T1",
        message: "M1",
        when: "W1",
        place: "P1",
        eventUrl: "https://jogabola.test/event/e1",
        responses: { going: "Yes1", notGoing: "No1" },
      }),
    ["T1", "M1", "W1", "P1", "Yes1", "No1", "choice=yes", "choice=no"],
    m => m.event.where,
  ],
  ...[undefined, false, true].map(
    (joinsRoster): Case => [
      `team invitation, roster ${joinsRoster}`,
      locale =>
        createElement(TeamInvitationEmail, {
          locale,
          name: "Ana",
          teamName: "Galos",
          role: "R1",
          joinsRoster,
          url: "https://jogabola.test/team-invitations/tok-1",
        }),
      ["Ana", "Galos", "R1", "/team-invitations/tok-1"],
      m => m.layout.rights,
    ],
  ),
  [
    "message from the team",
    locale =>
      createElement(RosterMessageEmail, {
        locale,
        name: "Ana",
        subject: "S1",
        message: "Line 1\n<b>Line 2</b>",
      }),
    ["Ana", "S1", "Line 1", "<br/>&lt;b&gt;Line 2"],
    m => m.rosterMessage.footer,
  ],
];

describe.each(locales)("emails in %s", locale => {
  it.each(cases)("%s", async (_name, element, present, title) => {
    const html = (await render(element(locale)))
      .replace(/<!--.*?-->/g, "")
      .replaceAll("&#x27;", "'");
    const m = messages[locale].emails;

    expect(html).toContain(`lang="${locale}"`);
    expect(html).toContain(title(m));
    expect(html).toContain(m.layout.privacy);
    for (const text of present) expect(html).toContain(text);
    // Text without its own color follows the mail client and can vanish.
    for (const [tag] of html.matchAll(/<(?:p|a)\s[^>]*>/g))
      expect(tag).toMatch(/[";]color:#/);
    expect(html).not.toMatch(/\p{Extended_Pictographic}(?<![©])/u);
    // A missing key renders its path; an unfilled one leaves braces or tags.
    expect(html).not.toMatch(/emails\.[a-z]/i);
    expect(html).not.toMatch(/\{[a-z]+[,}]|<(link|name|urgent)>/i);
  });
});
