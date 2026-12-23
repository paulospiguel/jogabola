export type ScheduleType = "fixed" | "range" | "recurring";

export interface CreateEventFormState {
  type: "game" | "training" | "challenge" | "other";
  title: string;
  coverImageUrl: string | null;
  startDate: Date | null;
  location: string;
  maxPlayers: string;
  scheduleType: ScheduleType;
  /** Multi-day event end (scheduleType === "range"). */
  endDate: Date | null;
  /** Recurring series boundary (scheduleType === "recurring"). */
  recurrenceEndDate: Date | null;
  recurrence: "once" | "weekly" | "monthly";
  priceCents: number;
  rosterOnly: boolean;
}

export type SetFormField = <K extends keyof CreateEventFormState>(
  k: K,
  v: CreateEventFormState[K],
) => void;
