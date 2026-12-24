/**
 * Heartbeats dos crons (Better Stack ou equivalente). Cada cron faz ping ao
 * URL configurado quando termina com sucesso, e a `/fail` quando falha. Se o
 * ping deixar de chegar, o serviço de monitorização avisa. Sem URL é um no-op.
 */
export type HeartbeatJob = "event-reminders" | "payment-reminders";

const ENV_BY_JOB: Record<HeartbeatJob, string> = {
  "event-reminders": "HEARTBEAT_URL_EVENT_REMINDERS",
  "payment-reminders": "HEARTBEAT_URL_PAYMENT_REMINDERS",
};

export function getHeartbeatUrl(job: HeartbeatJob, ok: boolean) {
  const base = process.env[ENV_BY_JOB[job]]?.trim();
  if (!base) return null;
  try {
    const url = new URL(base);
    if (url.protocol !== "https:") return null;
    if (!ok) url.pathname = `${url.pathname.replace(/\/+$/, "")}/fail`;
    return url.toString();
  } catch {
    return null;
  }
}

export async function pingHeartbeat(job: HeartbeatJob, ok: boolean) {
  const url = getHeartbeatUrl(job, ok);
  if (!url) return;
  try {
    await fetch(url, { method: "GET", signal: AbortSignal.timeout(5000) });
  } catch (error) {
    console.warn(`[heartbeat:${job}] ping falhou`, error);
  }
}
