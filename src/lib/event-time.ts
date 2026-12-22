/**
 * An event stops accepting new confirmations once it is over:
 * `endsAt` when defined, otherwise its start time.
 */
export function hasEventEnded(
  event: { startsAt: Date | string | null; endsAt?: Date | string | null },
  now: Date = new Date(),
): boolean {
  const reference = event.endsAt ?? event.startsAt;
  if (!reference) return false;
  return new Date(reference).getTime() < now.getTime();
}

export function cancellationAmount(priceCents?: number | null) {
  return priceCents || 500;
}
/** Shared by the confirmation dialog and transactional cancellation. */
export function lateCancellationFine(
  start: Date | string,
  status: string | null,
  priceCents?: number | null,
  now = Date.now(),
) {
  const remaining = new Date(start).getTime() - now;
  return status === "confirmed" && remaining > 0 && remaining < 86400000
    ? cancellationAmount(priceCents)
    : null;
}
