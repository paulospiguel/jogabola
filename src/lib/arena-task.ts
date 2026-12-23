export const ARENA_TASKS = [
  "attendance",
  "payment_review",
  "onboarding",
  "roster",
  "dashboard",
] as const;
export type ArenaTask = (typeof ARENA_TASKS)[number];
export const ARENA_STAGES = [
  "started",
  "first_action",
  "completed",
  "error",
] as const;
export type ArenaStage = (typeof ARENA_STAGES)[number];

export function viewportClass(width: number) {
  return width < 768 ? "small" : width < 1024 ? "medium" : "large";
}

export function createTaskTracker() {
  let attempt: string | undefined;
  const seen = new Set<ArenaStage>();
  const reset = () => {
    seen.clear();
    attempt = undefined;
  };
  return {
    reset,
    restartIfCompleted: () => {
      if (seen.has("completed")) reset();
    },
    record(
      stage: ArenaStage,
      allowed: boolean,
      emit: (attempt: string) => void,
    ) {
      if (!allowed || seen.has(stage) || seen.has("completed")) return;
      if (stage !== "started" && !seen.has("started")) return;
      if (
        (stage === "completed" || stage === "error") &&
        !seen.has("first_action")
      )
        return;
      try {
        attempt ??= crypto.randomUUID();
        emit(attempt);
        if (stage !== "error") seen.add(stage);
      } catch {
        // A telemetry failure must not interrupt the task.
      }
    },
  };
}
