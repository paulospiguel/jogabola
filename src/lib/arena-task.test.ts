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
  tracker.record("completed", true, emit);
  tracker.record("error", true, emit);
  expect(emit).not.toHaveBeenCalled();
  tracker.record("started", true, emit);
  tracker.record("first_action", true, emit);
  tracker.record("completed", true, () => {
    throw new Error("offline");
  });
  for (let i = 0; i < 2; i++) {
    tracker.record("error", true, emit);
  }
  tracker.record("completed", true, emit);
  tracker.record("completed", true, emit);
  tracker.record("error", true, emit);
  expect(emit).toHaveBeenCalledTimes(5);
  expect(new Set(emit.mock.calls.map(([id]) => id)).size).toBe(1);
  tracker.reset();
  tracker.record("started", true, emit);
  expect(emit.mock.calls[5][0]).not.toBe(emit.mock.calls[0][0]);
});

it("only starts a new attempt on a fresh action after a confirmed result", () => {
  const tracker = createTaskTracker();
  const emit = vi.fn();
  const open = () => {
    tracker.restartIfCompleted();
    tracker.record("started", true, emit);
    tracker.record("first_action", true, emit);
  };
  open();
  tracker.record("error", true, emit);
  open();
  tracker.record("completed", true, emit);
  open();
  expect(emit).toHaveBeenCalledTimes(6);
  expect(emit.mock.calls[0][0]).toBe(emit.mock.calls[3][0]);
  expect(emit.mock.calls[4][0]).not.toBe(emit.mock.calls[0][0]);
});
