import { ATTENDANCE_STATUS } from "@/constants/attendance";

export function filterUnanswered<T extends { status: string }>(
  participants: T[],
): T[] {
  return participants.filter(
    participant => participant.status === ATTENDANCE_STATUS.PENDING,
  );
}
