import { ATTENDANCE_STATUS } from "@/constants/attendance";

import { personalResponseLabel } from "@/lib/arena-personal-response";

export function waitingBadge(status: string, enabled: boolean) {
  if (status === ATTENDANCE_STATUS.RESERVE) return "reserve";
  if (personalResponseLabel(status) === "personal.absent") return "refused";
  return status === ATTENDANCE_STATUS.PENDING || !enabled
    ? "pending"
    : "refused";
}
