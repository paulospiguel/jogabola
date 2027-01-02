import { classifyErrorSafely } from "@/lib/safe-error";

export async function onUserCreated(user: {
  name: string;
  email: string;
  locale?: unknown;
}) {
  try {
    const { sendWelcomeEmail } = await import("@/lib/email");
    await sendWelcomeEmail(
      user.email,
      user.name,
      typeof user.locale === "string" ? user.locale : undefined,
    );
  } catch (error) {
    console.error(
      "[user-lifecycle] Failed to send welcome email",
      classifyErrorSafely(error),
    );
  }
}
