import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { emailOTP } from "better-auth/plugins";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { logAuthLibraryMessage } from "@/lib/auth-error-logger";
import { checkAndRecordOtpRateLimit } from "@/lib/auth-otp-rate-limit";
import { isAllowedServerProfileImage } from "@/lib/profile-image";
import { authConfig } from "./auth/config";
import { getUserLocale } from "./utils";

const env = authConfig.getEnv();
const trustedOrigins = authConfig.getTrustedOrigins();

function normalizeImage(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

const socialProviders = {
  ...(env.google.enabled &&
    env.google.clientId &&
    env.google.clientSecret && {
      google: {
        clientId: env.google.clientId,
        clientSecret: env.google.clientSecret,
        scopes: ["openid", "email", "profile"],
        overrideUserInfoOnSignIn: true,
      },
    }),
  ...(env.apple.enabled &&
    env.apple.clientId &&
    env.apple.clientSecret &&
    env.apple.teamId &&
    env.apple.keyId &&
    env.apple.privateKey && {
      apple: {
        clientId: env.apple.clientId,
        clientSecret: env.apple.clientSecret,
        teamId: env.apple.teamId,
        keyId: env.apple.keyId,
        privateKey: env.apple.privateKey,
      },
    }),
};

function getAccountDeletionState(id: string) {
  return db.query.user.findFirst({
    columns: { anonymizedAt: true },
    where: eq(schema.user.id, id),
  });
}

export const auth = betterAuth({
  // The route handler answers and logs unexpected errors without their values.
  onAPIError: { throw: true },
  logger: { log: logAuthLibraryMessage },
  baseURL: env.baseURL,
  trustedOrigins,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      ...schema,
    },
  }),
  ...(socialProviders && { socialProviders }),
  plugins: [
    passkey({
      // O rpID tem de ser o host registável onde a app é servida.
      // Deriva do baseURL, mas permite override explícito via PASSKEY_RP_ID
      // (essencial para domínio em produção ou túnel HTTPS em testes mobile).
      rpID:
        process.env.PASSKEY_RP_ID ||
        (env.baseURL ? new URL(env.baseURL).hostname : "localhost"),
      rpName: "JogaBola",
      // Aceitar qualquer origem confiável na verificação (localhost, 127.0.0.1,
      // IPs da rede local e domínios configurados) em vez de uma única origem.
      origin: trustedOrigins,
    }),
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 5,
      resendStrategy: "reuse",
      async sendVerificationOTP({ email, otp, type }) {
        if (type !== "sign-in") return;
        const rateLimitResult = await checkAndRecordOtpRateLimit(email);
        if (!rateLimitResult.allowed) {
          throw new APIError("TOO_MANY_REQUESTS", {
            message: rateLimitResult.errorCode,
          });
        }
        const { sendAuthOtp } = await import("@/lib/email");
        const result = await sendAuthOtp(email, otp);
        if (!result.success) {
          throw new Error("AUTH_OTP_EMAIL_SEND_FAILED");
        }
      },
    }),
  ],
  session: {
    expiresIn: authConfig.session.expiresIn,
    updateAge: authConfig.session.updateAge,
    freshAge: 0,
    additionalFields: {
      // Set only by the server, after it checks the team access.
      teamId: {
        type: "number",
        input: false,
      },
    },
  },
  secret: env.secret,
  databaseHooks: {
    session: {
      create: {
        before: async session => {
          const account = await getAccountDeletionState(session.userId);
          if (!account || account.anonymizedAt) return false;

          const userTeams = await db
            .select({ id: schema.teams.id })
            .from(schema.teams)
            .where(
              and(
                eq(schema.teams.ownerId, session.userId),
                isNull(schema.teams.archivedAt),
              ),
            )
            .limit(1);

          if (userTeams.length > 0) {
            return {
              data: {
                ...session,
                teamId: userTeams[0].id,
              },
            };
          }
          return { data: session };
        },
        after: async session => {
          const account = await getAccountDeletionState(session.userId);
          if (account?.anonymizedAt) {
            await db
              .delete(schema.session)
              .where(eq(schema.session.id, session.id));
          }
        },
      },
    },
    user: {
      create: {
        before: async user => ({
          data: {
            ...user,
            image: normalizeImage(user.image),
            locale: await getUserLocale(),
          },
        }),
        after: async user => {
          const { onUserCreated } = await import("@/lib/user-lifecycle");
          await onUserCreated(user);
        },
      },
      update: {
        before: async (user, ctx) => {
          if (!Object.hasOwn(user, "image")) {
            return { data: user };
          }

          const rawImage =
            typeof user.image === "string" || user.image === null
              ? user.image
              : undefined;
          const normalized = normalizeImage(rawImage);

          if (normalized !== null) {
            const targetUserId =
              (typeof user.id === "string" && user.id) ||
              ctx?.context?.session?.user?.id ||
              "";
            if (!isAllowedServerProfileImage(normalized, null, targetUserId)) {
              throw new APIError("BAD_REQUEST", {
                message: "VALIDATION_IMAGE_URL_INVALID",
              });
            }
          }

          return {
            data: {
              ...user,
              image: normalized,
            },
          };
        },
      },
    },
  },
  user: {
    additionalFields: {
      locale: {
        type: "string",
        defaultValue: "pt",
      },
      notificationsEnabled: {
        type: "boolean",
        defaultValue: true,
      },
      role: {
        type: "string",
        input: false,
      },
      onboardingCompleted: {
        type: "boolean",
        defaultValue: false,
        input: false,
      },
      planTier: {
        type: "string",
        defaultValue: "free",
        input: false,
      },
    },
  },
});
