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

/** Shared by the confirmation dialog and transactional cancellation. */
export function lateCancellationFine(
  start: Date | string,
  status: string | null,
  fineCents?: number | null,
  now = Date.now(),
) {
  const remaining = new Date(start).getTime() - now;
  return fineCents &&
    fineCents > 0 &&
    status === "confirmed" &&
    remaining > 0 &&
    remaining < 86400000
    ? fineCents
    : null;
}
