import { expect, it, vi } from "vitest";
import { createTaskTracker } from "./arena-task";

it("tracks a stage once per consented task even after re-renders", () => {
  const tracker = createTaskTracker();
  const emit = vi.fn();
  tracker.record("started", false, emit);
  expect(emit).not.toHaveBeenCalled();
  tracker.record("started", true, emit);
  tracker.record("started", true, emit);
  expect(emit).toHaveBeenCalledTimes(1);
  tracker.reset();
  tracker.record("started", true, emit);
  expect(emit).toHaveBeenCalledTimes(2);
});

it("allows retry errors without duplicating completion or interrupting the task", () => {
  const tracker = createTaskTracker();
  const emit = vi.fn();
  tracker.record("completed", true, () => {
    throw new Error("offline");
  });
  for (let i = 0; i < 2; i++) {
    tracker.record("error", true, emit);
    tracker.record("completed", true, emit);
  }
  expect(emit).toHaveBeenCalledTimes(3);
});
