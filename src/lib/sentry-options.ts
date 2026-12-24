import type { ErrorEvent } from "@sentry/nextjs";

/**
 * Opções partilhadas do Sentry (servidor e browser). Sem DSN configurado o
 * Sentry fica desligado, por isso é seguro em local, CI e preview.
 */
export function getSentryOptions(dsn: string | undefined) {
  return {
    dsn: dsn?.trim() || undefined,
    enabled: Boolean(dsn?.trim()),
    environment:
      process.env.NEXT_PUBLIC_VERCEL_ENV ??
      process.env.VERCEL_ENV ??
      process.env.NODE_ENV,
    release:
      process.env.NEXT_PUBLIC_APP_VERSION ??
      process.env.VERCEL_GIT_COMMIT_SHA ??
      undefined,
    // Só erros. Sem tracing, replay nem logs, para ficar no plano gratuito
    // (ver docs/development/observability.md).
    tracesSampleRate: 0,
    sendDefaultPii: false,
    beforeSend: scrubEvent,
  };
}

/** Remove dados pessoais que o SDK possa ter anexado (RGPD). */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  if (event.user) event.user = { id: event.user.id };
  if (event.request) {
    delete event.request.cookies;
    delete event.request.headers;
    delete event.request.data;
    delete event.request.query_string;
  }
  return event;
}
