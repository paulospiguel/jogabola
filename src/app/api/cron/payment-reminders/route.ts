import * as Sentry from "@sentry/nextjs";
import { isAuthorizedCron } from "@/lib/cron-auth";
import { sendPaymentRemindersCron } from "@/lib/cron-reminders";
import { pingHeartbeat } from "@/lib/heartbeat";

/**
 * Cron: dispara lembretes de pagamento em atraso.
 * Schedule: 0 9 * * * (todos os dias às 9h)
 * Varre pagamentos pendentes cujo prazo já passou.
 */
async function run(req: Request) {
  if (!isAuthorizedCron(req)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { sent, skipped } = await sendPaymentRemindersCron();

  console.info("[cron:payment-reminders] done", { sent, skipped });

  return Response.json({
    ok: true,
    sent,
    skipped,
  });
}

export async function GET(req: Request) {
  if (!isAuthorizedCron(req)) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const response = await run(req);
    await pingHeartbeat("payment-reminders", true);
    return response;
  } catch (error) {
    Sentry.captureException(error, { tags: { cron: "payment-reminders" } });
    await pingHeartbeat("payment-reminders", false);
    throw error;
  }
}
