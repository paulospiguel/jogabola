import { createHash } from "node:crypto";
import { render } from "@react-email/components";
import nodemailer from "nodemailer";
import * as React from "react";
import { Resend } from "resend";
import { AttendanceConfirmedEmail } from "@/components/emails/attendance-confirmed-email";
import { AuthOtpEmail } from "@/components/emails/auth-otp-email";
import { ClubTransferEmail } from "@/components/emails/club-transfer-email";
import { EventReminderEmail } from "@/components/emails/event-reminder-email";
import { GuestRsvpOtpEmail } from "@/components/emails/guest-rsvp-otp-email";
import { PaymentProofRequestEmail } from "@/components/emails/payment-proof-request-email";
import { TeamTransferEmail } from "@/components/emails/team-transfer-email";
import { WelcomeEmail } from "@/components/emails/welcome-email";
import { emailDate, emailMessages } from "./email-messages";
import { getUserLocale } from "./utils";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : undefined;
const smtpTransport = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 1025),
      secure: process.env.SMTP_SECURE === "true",
      ...(process.env.SMTP_USER && process.env.SMTP_PASSWORD
        ? {
            auth: {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASSWORD,
            },
          }
        : {}),
    })
  : undefined;

const FROM_EMAIL =
  process.env.EMAIL_FROM ||
  process.env.RESEND_EMAIL_FROM ||
  "JogaBola <noreply@jogabola.app>";

export type EmailDeliveryErrorCode =
  | "RESEND_API_KEY_MISSING"
  | "RESEND_API_KEY_INVALID"
  | "RESEND_FROM_INVALID"
  | "RESEND_DOMAIN_NOT_VERIFIED"
  | "RESEND_DEV_DOMAIN_RESTRICTED"
  | "EMAIL_SEND_FAILED";

function isDev() {
  return (
    process.env.NODE_ENV !== "production" &&
    !process.env.RESEND_API_KEY &&
    !smtpTransport
  );
}

function errorText(error: unknown) {
  if (typeof error === "string") return error;
  if (!error || typeof error !== "object") return "";
  try {
    const { name, message, cause } = error as Record<string, unknown>;
    return [name, message, cause]
      .filter(value => typeof value === "string")
      .join(" ");
  } catch {
    return "";
  }
}

export function getEmailDeliveryErrorCode(
  error: unknown,
): EmailDeliveryErrorCode {
  const text = errorText(error).toLowerCase();

  if (text.includes("resend_api_key is not configured")) {
    return "RESEND_API_KEY_MISSING";
  }
  if (text.includes("invalid_api_key") || text.includes("api key is invalid")) {
    return "RESEND_API_KEY_INVALID";
  }
  if (
    text.includes("invalid `from`") ||
    text.includes("invalid from") ||
    text.includes("sender email address")
  ) {
    return "RESEND_FROM_INVALID";
  }
  if (
    text.includes("resend.dev") &&
    (text.includes("only send testing emails") ||
      text.includes("only send") ||
      text.includes("verify a domain"))
  ) {
    return "RESEND_DEV_DOMAIN_RESTRICTED";
  }
  if (
    text.includes("domain is not verified") ||
    text.includes("domain has not been verified") ||
    text.includes("please, add and verify your domain")
  ) {
    return "RESEND_DOMAIN_NOT_VERIFIED";
  }

  return "EMAIL_SEND_FAILED";
}

// ── Public send functions ─────────────────────────────────────────────────

// Pass the saved language of a known recipient. Without one, the text follows
// the current request, and Portuguese when there is no request (cron).
async function recipientMessages(locale?: string | null) {
  return emailMessages(locale ?? (await getUserLocale()));
}

const TRANSFER_DATE = {
  day: "numeric",
  month: "long",
  year: "numeric",
} as const;

export async function sendAuthOtp(
  to: string,
  otp: string,
  locale?: string | null,
) {
  const { locale: language, t } = await recipientMessages(locale);
  return sendTransactionalEmail({
    to,
    subject: t("authOtp.subject", { otp }),
    react: React.createElement(AuthOtpEmail, {
      locale: language,
      otp,
      email: to,
    }),
  });
}

export async function sendWelcomeEmail(
  to: string,
  name: string,
  locale?: string | null,
) {
  const { locale: language, t } = await recipientMessages(locale);
  return sendTransactionalEmail({
    to,
    subject: t("welcome.subject"),
    react: React.createElement(WelcomeEmail, {
      locale: language,
      name,
      email: to,
    }),
  });
}

export async function sendGuestRsvpOtp(
  to: string,
  name: string,
  otp: string,
  event?: { title?: string; date?: string; location?: string },
  locale?: string | null,
) {
  const { locale: language, t } = await recipientMessages(locale);
  return sendTransactionalEmail({
    to,
    subject: t("guestOtp.subject", { otp }),
    react: React.createElement(GuestRsvpOtpEmail, {
      locale: language,
      name,
      otp,
      eventTitle: event?.title,
      eventDate: event?.date,
      eventLocation: event?.location,
    }),
  });
}

export async function sendAttendanceConfirmed(
  to: string,
  name: string,
  event: {
    id: number;
    eventRef?: string;
    actionLabel?: string;
    title: string;
    date: string;
    time: string;
    location: string;
    spotsLeft?: number;
  },
  isGuest = false,
  locale?: string | null,
) {
  const { locale: language, t } = await recipientMessages(locale);
  return sendTransactionalEmail({
    to,
    subject: t("attendance.subject", { event: event.title }),
    react: React.createElement(AttendanceConfirmedEmail, {
      locale: language,
      name,
      eventTitle: event.title,
      eventDate: event.date,
      eventTime: event.time,
      eventLocation: event.location,
      eventId: event.id,
      eventRef: event.eventRef,
      actionLabel: event.actionLabel,
      isGuest,
      spotsLeft: event.spotsLeft,
    }),
  });
}

export async function sendEventReminder(
  to: string,
  name: string,
  event: {
    eventRef: string;
    isGuest?: boolean;
    rosterOnly?: boolean;
    title: string;
    date: string;
    time: string;
    location: string;
    hoursUntil: number;
    confirmedCount: number;
    totalSpots: number;
  },
  locale?: string | null,
) {
  const { locale: language, t } = await recipientMessages(locale);
  return sendTransactionalEmail({
    to,
    subject:
      event.hoursUntil <= 24
        ? t("reminder.subjectTomorrow", { event: event.title })
        : t("reminder.subjectDays", {
            event: event.title,
            days: Math.round(event.hoursUntil / 24),
          }),
    react: React.createElement(EventReminderEmail, {
      locale: language,
      name,
      eventTitle: event.title,
      eventDate: event.date,
      eventTime: event.time,
      eventLocation: event.location,
      eventRef: event.eventRef,
      isGuest: event.isGuest,
      rosterOnly: event.rosterOnly,
      hoursUntil: event.hoursUntil,
      confirmedCount: event.confirmedCount,
      totalSpots: event.totalSpots,
    }),
  });
}

export async function sendPaymentProofRequest(
  to: string,
  payment: {
    name: string;
    eventTitle: string;
    eventDate: string;
    eventTime: string;
    amountCents: number;
    currency: string;
    eventRef: string;
    isGuest?: boolean;
    rosterOnly?: boolean;
    paymentId: number;
  },
  locale?: string | null,
) {
  const { locale: language, t } = await recipientMessages(locale);
  return sendTransactionalEmail({
    to,
    subject: t("proofRequest.subject", { event: payment.eventTitle }),
    react: React.createElement(PaymentProofRequestEmail, {
      ...payment,
      locale: language,
    }),
  });
}

export async function sendTeamTransferEmail(
  to: string,
  transfer: {
    teamName: string;
    fromName: string;
    expiresAt: Date;
    token: string;
  },
  locale?: string | null,
) {
  const { locale: language, t } = await recipientMessages(locale);
  return sendTransactionalEmail({
    to,
    subject: t("teamTransfer.subject", { team: transfer.teamName }),
    react: React.createElement(TeamTransferEmail, {
      locale: language,
      teamName: transfer.teamName,
      fromName: transfer.fromName,
      expiresAt: emailDate(transfer.expiresAt, language, TRANSFER_DATE),
      token: transfer.token,
    }),
  });
}

export async function sendClubTransferEmail(
  to: string,
  transfer: {
    clubName: string;
    fromName: string;
    expiresAt: Date;
    token: string;
  },
  locale?: string | null,
) {
  const { locale: language, t } = await recipientMessages(locale);
  return sendTransactionalEmail({
    to,
    subject: t("clubTransfer.subject", { club: transfer.clubName }),
    react: React.createElement(ClubTransferEmail, {
      locale: language,
      clubName: transfer.clubName,
      fromName: transfer.fromName,
      expiresAt: emailDate(transfer.expiresAt, language, TRANSFER_DATE),
      token: transfer.token,
    }),
  });
}

function logDeliveryFailure(error: unknown) {
  console.error("[email] delivery failed", {
    code: getEmailDeliveryErrorCode(error),
  });
}

export async function sendTransactionalEmail({
  to,
  subject,
  html,
  react,
  idempotencyKey,
}: {
  to: string;
  subject: string;
  html?: string;
  react?: React.ReactElement;
  idempotencyKey?: string;
}) {
  if (isDev()) {
    console.info("[email] simulated delivery");
    return { success: true as const };
  }

  if (!resend && smtpTransport) {
    try {
      const delivery = await smtpTransport.sendMail({
        from: FROM_EMAIL,
        to,
        subject,
        html: react ? await render(react) : (html ?? ""),
        messageId: idempotencyKey
          ? `<${createHash("sha256").update(idempotencyKey).digest("hex")}@jogabola.app>`
          : undefined,
      });
      console.info("[email:smtp] delivered", { id: delivery.messageId });
      return { success: true as const };
    } catch (error) {
      logDeliveryFailure(error);
      return { success: false as const, error };
    }
  }

  if (!resend) {
    const error = new Error("RESEND_API_KEY is not configured");
    logDeliveryFailure(error);
    return { success: false as const, error };
  }

  try {
    const payload = react
      ? { from: FROM_EMAIL, to, subject, react }
      : { from: FROM_EMAIL, to, subject, html: html ?? "" };
    const response = await resend.emails.send(
      payload,
      idempotencyKey ? { idempotencyKey } : undefined,
    );
    if (response.error) {
      logDeliveryFailure(response.error);
      return { success: false as const, error: response.error };
    }
    console.info("[email] delivered", { id: response.data?.id });
    return { success: true as const, data: response.data };
  } catch (error) {
    logDeliveryFailure(error);
    return { success: false as const, error };
  }
}

export { sendTransactionalEmail as sendEmail };
