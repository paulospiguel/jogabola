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
