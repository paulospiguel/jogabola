import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { logAuthErrorSafely } from "@/lib/auth-error-logger";

/**
 * Unexpected errors reach this point (`onAPIError.throw`) instead of the
 * library's own console output, which prints the failed query with its values.
 */
async function handler(request: Request) {
  try {
    return await auth.handler(request);
  } catch (error) {
    logAuthErrorSafely(error);
    return new Response(null, { status: 500 });
  }
}

export const { GET, POST } = toNextJsHandler(handler);
