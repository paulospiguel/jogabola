export type ArenaTask =
  | "attendance"
  | "payment_review"
  | "onboarding"
  | "roster"
  | "dashboard";
export type ArenaStage = "started" | "first_action" | "completed" | "error";

export function createTaskTracker() {
  const seen = new Set<ArenaStage>();
  return {
    reset: () => seen.clear(),
    record(stage: ArenaStage, allowed: boolean, emit: () => void) {
      if (!allowed || seen.has(stage)) return;
      try {
        emit();
        if (stage !== "error") seen.add(stage);
      } catch {
        // A telemetry failure must not interrupt the task.
      }
    },
  };
}
