"use server";

import { randomInt, randomUUID } from "node:crypto";
import { desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { verification } from "@/db/schema";
import {
  getClientIpHash,
  getEmailRateLimitIdentifier,
  getIpRateLimitIdentifier,
  OTP_ALLOWED_ATTEMPTS,
  OTP_EMAIL_MAX_REQUESTS,
  OTP_IP_MAX_REQUESTS,
  OTP_RATE_LIMIT_WINDOW_MS,
  OTP_RESEND_COOLDOWN_MS,
  OTP_TTL_MS,
  parseRateLimitValue,
  upsertRateLimitRow,
} from "@/lib/auth-otp-rate-limit";
import {
  type EmailDeliveryErrorCode,
  getEmailDeliveryErrorCode,
  sendAuthOtp,
} from "@/lib/email";

type AuthOtpErrorCode =
  | EmailDeliveryErrorCode
  | "OTP_COOLDOWN"
  | "OTP_LOCKED"
  | "RATE_LIMITED";

type RequestAuthSignInOTPResult =
  | { success: true }
  | {
      success: false;
      errorCode?: AuthOtpErrorCode;
      retryAfterSeconds?: number;
      error: string;
    };

const emailSchema = z.string().email();

function generateOTP() {
  return randomInt(100000, 1000000).toString();
}

function getSignInOtpIdentifier(email: string) {
  return `sign-in-otp-${email}`;
}

function splitOtpValue(value: string): { otp: string; attempts: number } {
  const idx = value.lastIndexOf(":");
  if (idx === -1) return { otp: value, attempts: 0 };
  const otp = value.slice(0, idx);
  const parsed = Number.parseInt(value.slice(idx + 1), 10);
  return {
    otp,
    attempts: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
  };
}

export async function requestAuthSignInOTP(
  rawEmail: string,
): Promise<RequestAuthSignInOTPResult> {
  const parsed = emailSchema.safeParse(rawEmail.trim().toLowerCase());

  if (!parsed.success) {
    return { success: false, error: "Email inválido." };
  }

  const email = parsed.data;
  const identifier = getSignInOtpIdentifier(email);
  const emailRateLimitIdentifier = getEmailRateLimitIdentifier(email);
  const ipHash = await getClientIpHash();
  const ipRateLimitIdentifier = ipHash
    ? getIpRateLimitIdentifier(ipHash)
    : null;
  const identifiers = ipRateLimitIdentifier
    ? [identifier, emailRateLimitIdentifier, ipRateLimitIdentifier]
    : [identifier, emailRateLimitIdentifier];

  const now = new Date();
  const nowMs = now.getTime();

  try {
    const rows = await db
      .select()
      .from(verification)
      .where(inArray(verification.identifier, identifiers))
      .orderBy(desc(verification.updatedAt), desc(verification.createdAt));

    const existingOtp = rows.find(row => row.identifier === identifier);
    const emailRateLimitRow = rows.find(
      row => row.identifier === emailRateLimitIdentifier,
    );
    const ipRateLimitRow = ipRateLimitIdentifier
      ? rows.find(row => row.identifier === ipRateLimitIdentifier)
      : undefined;

    const parsedEmailRl = emailRateLimitRow
      ? parseRateLimitValue(emailRateLimitRow.value)
      : null;
    const parsedIpRl = ipRateLimitRow
      ? parseRateLimitValue(ipRateLimitRow.value)
      : null;

    const lastSentMs = parsedEmailRl
      ? parsedEmailRl.lastSentMs
      : ((existingOtp?.updatedAt ?? existingOtp?.createdAt)?.getTime() ?? null);

    if (lastSentMs !== null && nowMs - lastSentMs < OTP_RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((OTP_RESEND_COOLDOWN_MS - (nowMs - lastSentMs)) / 1000),
      );
      return {
        success: false,
        errorCode: "OTP_COOLDOWN",
        retryAfterSeconds,
        error: `Aguarda ${retryAfterSeconds}s antes de pedir um novo código.`,
      };
    }

    const parsedOtp = existingOtp ? splitOtpValue(existingOtp.value) : null;
    const isOtpUnexpired = Boolean(existingOtp && existingOtp.expiresAt > now);

    if (
      isOtpUnexpired &&
      parsedOtp &&
      parsedOtp.attempts >= OTP_ALLOWED_ATTEMPTS
    ) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(((existingOtp?.expiresAt.getTime() ?? nowMs) - nowMs) / 1000),
      );
      return {
        success: false,
        errorCode: "OTP_LOCKED",
        retryAfterSeconds,
        error: `Demasiadas tentativas. Tenta novamente dentro de ${retryAfterSeconds}s.`,
      };
    }

    const emailWindowActive = Boolean(
      emailRateLimitRow &&
        emailRateLimitRow.expiresAt > now &&
        parsedEmailRl !== null,
    );
    if (
      emailWindowActive &&
      parsedEmailRl &&
      parsedEmailRl.count >= OTP_EMAIL_MAX_REQUESTS
    ) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(
          ((emailRateLimitRow?.expiresAt.getTime() ?? nowMs) - nowMs) / 1000,
        ),
      );
      return {
        success: false,
        errorCode: "RATE_LIMITED",
        retryAfterSeconds,
        error: `Demasiados pedidos de código. Tenta novamente dentro de ${retryAfterSeconds}s.`,
      };
    }

    const ipWindowActive = Boolean(
      ipRateLimitRow && ipRateLimitRow.expiresAt > now && parsedIpRl !== null,
    );
    if (
      ipWindowActive &&
      parsedIpRl &&
      parsedIpRl.count >= OTP_IP_MAX_REQUESTS
    ) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(
          ((ipRateLimitRow?.expiresAt.getTime() ?? nowMs) - nowMs) / 1000,
        ),
      );
      return {
        success: false,
        errorCode: "RATE_LIMITED",
        retryAfterSeconds,
        error: `Demasiados pedidos de código. Tenta novamente dentro de ${retryAfterSeconds}s.`,
      };
    }

    const canReuseActiveOtp = Boolean(
      isOtpUnexpired &&
        parsedOtp &&
        parsedOtp.attempts < OTP_ALLOWED_ATTEMPTS &&
        /^\d{6}$/.test(parsedOtp.otp),
    );
    const otp = canReuseActiveOtp && parsedOtp ? parsedOtp.otp : generateOTP();
    const expiresAt = new Date(nowMs + OTP_TTL_MS);

    if (canReuseActiveOtp && existingOtp) {
      await db
        .update(verification)
        .set({
          expiresAt,
          updatedAt: now,
        })
        .where(eq(verification.id, existingOtp.id));
    } else {
      if (existingOtp) {
        await db
          .delete(verification)
          .where(eq(verification.identifier, identifier));
      }

      await db.insert(verification).values({
        id: randomUUID(),
        identifier,
        value: `${otp}:0`,
        expiresAt,
        createdAt: now,
        updatedAt: now,
      });
    }

    await upsertRateLimitRow({
      existingRow: emailRateLimitRow,
      identifier: emailRateLimitIdentifier,
      count: emailWindowActive && parsedEmailRl ? parsedEmailRl.count + 1 : 1,
      windowStartMs:
        emailWindowActive && parsedEmailRl
          ? parsedEmailRl.windowStartMs
          : nowMs,
      now,
      expiresAt:
        emailWindowActive && emailRateLimitRow
          ? emailRateLimitRow.expiresAt
          : new Date(nowMs + OTP_RATE_LIMIT_WINDOW_MS),
    });

    if (ipRateLimitIdentifier) {
      await upsertRateLimitRow({
        existingRow: ipRateLimitRow,
        identifier: ipRateLimitIdentifier,
        count: ipWindowActive && parsedIpRl ? parsedIpRl.count + 1 : 1,
        windowStartMs:
          ipWindowActive && parsedIpRl ? parsedIpRl.windowStartMs : nowMs,
        now,
        expiresAt:
          ipWindowActive && ipRateLimitRow
            ? ipRateLimitRow.expiresAt
            : new Date(nowMs + OTP_RATE_LIMIT_WINDOW_MS),
      });
    }

    if (
      !process.env.RESEND_API_KEY &&
      !process.env.SMTP_HOST &&
      process.env.NODE_ENV !== "production"
    ) {
      console.info(`[auth:email-otp] ${email} -> ${otp}`);
      return { success: true };
    }

    const emailResult = await sendAuthOtp(email, otp);

    if (!emailResult.success) {
      if (!canReuseActiveOtp) {
        await db
          .delete(verification)
          .where(eq(verification.identifier, identifier));
      }

      return {
        success: false,
        errorCode: getEmailDeliveryErrorCode(emailResult.error),
        error:
          "Não foi possível enviar o código por email. Confirma o email ou tenta novamente.",
      };
    }

    return { success: true };
  } catch (error) {
    console.error("[auth-otp] requestAuthSignInOTP failed:", error);

    return {
      success: false,
      error: "Erro ao enviar código. Tenta de novo.",
    };
  }
}
