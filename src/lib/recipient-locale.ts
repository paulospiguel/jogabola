import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { user } from "@/db/schema";

/**
 * Language saved by the account behind an address. Undefined when there is no
 * account, so the sender falls back to the language of the current request.
 */
export async function recipientLocale(
  email: string,
): Promise<string | undefined> {
  try {
    const [row] = await db
      .select({ locale: user.locale })
      .from(user)
      .where(eq(user.email, email.trim().toLowerCase()))
      .limit(1);
    return row?.locale;
  } catch {
    // The language never stops an email, and the address is not logged.
    return undefined;
  }
}
