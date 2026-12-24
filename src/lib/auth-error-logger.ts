import { classifyErrorSafely } from "@/lib/safe-error";

export function logAuthErrorSafely(error: unknown): void {
  console.error("[auth] request failed", {
    error: classifyErrorSafely(error),
  });
}

/**
 * Log output of the auth library. A database error carries the query values,
 * which here are sign-in codes, emails and session tokens, so only the fixed
 * text and the kind of error are written.
 */
export function logAuthLibraryMessage(
  level: "debug" | "info" | "warn" | "error",
  message: string,
  ...details: unknown[]
): void {
  const text = String(message).split("Failed query")[0].trim();
  const errors = details
    .filter(detail => detail instanceof Error)
    .map(classifyErrorSafely);
  console[level](`[auth] ${text || "database error"}`, ...errors);
}
