import { ATTENDANCE_STATUS, isCancelledStatus } from "@/constants/attendance";

export function personalResponseLabel(status: string | null) {
  if (status === ATTENDANCE_STATUS.CONFIRMED) return "presenceConfirmed";
  if (status === ATTENDANCE_STATUS.RESERVE) return "personal.waiting";
  if (
    status === "unavailable" ||
    status === ATTENDANCE_STATUS.REJECTED ||
    (status && isCancelledStatus(status))
  )
    return "personal.absent";
  return "personal.pending";
}
