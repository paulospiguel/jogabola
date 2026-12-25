import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getSentryOptions } = await import("@/lib/sentry-options");
    Sentry.init(getSentryOptions(process.env.SENTRY_DSN));
  }
}

// Envia para o Sentry os erros de pedidos do servidor (rotas, ações, RSC).
export const onRequestError = Sentry.captureRequestError;
