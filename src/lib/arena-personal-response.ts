import { ATTENDANCE_STATUS, isCancelledStatus } from "@/constants/attendance";

export function personalResponseLabel(status: string | null) {
  if (status === ATTENDANCE_STATUS.CONFIRMED) return "presenceConfirmed";
  if (status === ATTENDANCE_STATUS.RESERVE) return "personal.waiting";
  if (
    status === "unavailable" ||
    status === "refused" ||
    status === ATTENDANCE_STATUS.REJECTED ||
    (status && isCancelledStatus(status))
  )
    return "personal.absent";
  return "personal.pending";
}

export function filterUnanswered<T extends { status?: string }>(
  participants: T[],
): T[] {
  return participants.filter(
    participant =>
      participant.status === ATTENDANCE_STATUS.PENDING ||
      participant.status === "invited",
  );
}

export function groupResponses<T extends { status?: string }>(pending: T[]) {
  const unanswered = filterUnanswered(pending);
  const absent: T[] = [];
  const other: T[] = [];
  for (const participant of pending) {
    if (
      participant.status === ATTENDANCE_STATUS.PENDING ||
      participant.status === "invited"
    )
      continue;
    if (personalResponseLabel(participant.status ?? null) === "personal.absent")
      absent.push(participant);
    else other.push(participant);
  }
  return { unanswered, absent, other };
}
