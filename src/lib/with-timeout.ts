export class TimeoutError extends Error {
  constructor(ms: number) {
    super(`Request timed out after ${ms}ms`);
    this.name = "TimeoutError";
  }
}

/**
 * Rejects with a `TimeoutError` when `promise` hasn't settled within `ms`.
 *
 * Server Actions can't be aborted from the client, so a hung request would
 * otherwise keep a query in its loading state forever. Racing it against a
 * timer turns that into a regular query error the UI can show with a retry.
 */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(ms)), ms);
  });

  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}
