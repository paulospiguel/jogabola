import { describe, expect, it } from "vitest";
import { arenaReport } from "./arena-measurement";

const now = 2_000_000;
const attempt = crypto.randomUUID();
const sample = {
  task: "attendance",
  theme: "light",
  preference: "system",
  viewport: "small",
  attempt,
};
const event = (
  value: string,
  time: number,
  overrides: Record<string, unknown> = {},
) => ({
  name: "arena_task",
  consented: true,
  metadata: sample,
  time,
  value,
  ...overrides,
});
const start = event("started", 100);
const first = event("first_action", 110);
const complete = event("completed", 900);

describe("Arena cohort report", () => {
  it("counts unique attempts, tolerates unordered duplicates and excludes late events", () => {
    const failed = event("error", 120);
    const report = arenaReport(
      [
        complete,
        first,
        start,
        start,
        complete,
        failed,
        failed,
        event("error", 901),
        event("error", 140),
      ],
      now,
    );
    expect(report.tasks).toEqual([
      expect.objectContaining({
        task: "attendance",
        starts: 1,
        firstActions: 1,
        completed: 1,
        withErrors: 1,
        errors: 2,
        medianMs: 800,
        abandoned: 0,
        pending: 0,
        completionRate: 1,
      }),
    ]);
  });
  it("separates immature starts and enforces the inclusive 30-minute boundary", () => {
    const end = 100 + 30 * 60_000;
    expect(arenaReport([start], end - 1).tasks[0]).toMatchObject({
      pending: 1,
      abandoned: 0,
      completionRate: null,
    });
    expect(
      arenaReport([start, first, event("completed", end)], end).tasks[0],
    ).toMatchObject({ completed: 1, completionRate: 1 });
    expect(
      arenaReport([start, first, event("completed", end + 1)], now).tasks[0],
    ).toMatchObject({ abandoned: 1, completed: 0, completionRate: 0 });
  });
  it("keeps dimensions at start through rotation and uses the median of confirmed durations", () => {
    const other = { metadata: { ...sample, attempt: crypto.randomUUID() } };
    const report = arenaReport(
      [
        start,
        first,
        complete,
        event("started", 1000, other),
        event("first_action", 1000, other),
        event("completed", 3000, {
          metadata: { ...other.metadata, theme: "dark", viewport: "large" },
        }),
      ],
      now,
    );
    expect(report.tasks).toHaveLength(1);
    expect(report.tasks[0]).toMatchObject({
      starts: 2,
      medianMs: 1400,
      theme: "light",
      viewport: "small",
    });
  });
  it("discards orphan, mismatched and unconsented data and never outputs attempt IDs", () => {
    const report = arenaReport(
      [
        null,
        {},
        complete,
        { ...start, consented: false },
        { ...start, consented: undefined },
        { ...start, metadata: { ...sample, task: "unknown" } },
        event("started", now + 1),
      ],
      now,
    );
    expect(report).toEqual({ tasks: [], themeChanges: 0 });
    const rows = arenaReport(
      [start, first, { ...complete, metadata: { ...sample, task: "roster" } }],
      now,
    );
    expect(rows.tasks[0].completed).toBe(0);
    expect(JSON.stringify(rows)).not.toContain(attempt);
  });
  it("counts intentional changes only, and rejects invalid dimensions", () => {
    const c = event("dark", 500, { name: "arena_theme_changed" });
    expect(
      arenaReport(
        [
          c,
          { ...c, value: "system" },
          { ...c, consented: false },
          { ...start, metadata: { ...sample, theme: "x" } },
        ],
        now,
      ),
    ).toEqual({ tasks: [], themeChanges: 1 });
  });
});
