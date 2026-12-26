import { ARENA_STAGES, ARENA_TASKS } from "./arena-task";
import { APPEARANCES } from "./arena-theme";

const windowMs = 30 * 60 * 1000;
const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object";
const inList = <T extends string>(
  allowed: readonly T[],
  value: unknown,
): value is T => allowed.some(item => item === value);

type Attempt = {
  task: string;
  theme: string;
  preference: string;
  viewport: string;
  start: number;
  first?: number;
  finish?: number;
  errors: Set<number>;
};

function median(times: number[]) {
  if (!times.length) return null;
  times.sort((a, b) => a - b);
  const mid = Math.floor(times.length / 2);
  return times.length % 2 ? times[mid] : (times[mid - 1] + times[mid]) / 2;
}

// One opt-in export per cohort. Never join sessions, infer consent or echo raw rows.
export function arenaReport(input: unknown[], asOf: number) {
  const attempts = new Map<string, Attempt>();
  let themeChanges = 0;
  const rows = input
    .filter(isRecord)
    .filter(
      row =>
        row.consented === true &&
        typeof row.time === "number" &&
        Number.isSafeInteger(row.time) &&
        row.time >= 0 &&
        row.time <= asOf,
    )
    .sort(
      (a, b) =>
        Number(a.time) - Number(b.time) ||
        ARENA_STAGES.indexOf(a.value as (typeof ARENA_STAGES)[number]) -
          ARENA_STAGES.indexOf(b.value as (typeof ARENA_STAGES)[number]),
    );
  for (const row of rows) {
    if (!isRecord(row.metadata)) continue;
    const { value, name } = row;
    const { task, theme, preference, viewport, attempt } = row.metadata;
    if (
      !inList(["light", "dark"], theme) ||
      !inList(APPEARANCES, preference) ||
      !inList(["small", "medium", "large"], viewport)
    )
      continue;
    if (
      name === "arena_theme_changed" &&
      inList(APPEARANCES, value) &&
      value !== preference
    ) {
      themeChanges++;
      continue;
    }
    if (
      name !== "arena_task" ||
      !inList(ARENA_TASKS, task) ||
      !inList(ARENA_STAGES, value) ||
      typeof attempt !== "string" ||
      !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(attempt)
    )
      continue;
    const time = Number(row.time);
    const current = attempts.get(attempt);
    if (!current) {
      if (value === "started")
        attempts.set(attempt, {
          task,
          theme,
          preference,
          viewport,
          start: time,
          errors: new Set(),
        });
      continue;
    }
    if (
      current.task !== task ||
      current.finish !== undefined ||
      time - current.start > windowMs
    )
      continue;
    if (value === "first_action") current.first ??= time;
    if (current.first === undefined) continue;
    if (value === "completed") current.finish = time;
    if (value === "error") current.errors.add(time);
  }

  const groups = new Map<string, Attempt[]>();
  for (const attempt of attempts.values()) {
    const { task, theme, preference, viewport } = attempt;
    const key = [task, theme, preference, viewport].join("/");
    const group = groups.get(key) ?? [];
    group.push(attempt);
    groups.set(key, group);
  }
  const tasks = Array.from(groups.values(), group => {
    const { task, theme, preference, viewport } = group[0];
    const times = group.flatMap(a =>
      a.finish === undefined ? [] : [a.finish - a.start],
    );
    const abandoned = group.filter(
      a => a.finish === undefined && a.start + windowMs <= asOf,
    ).length;
    const completed = times.length;
    const pending = group.length - abandoned - completed;
    return {
      task,
      theme,
      preference,
      viewport,
      starts: group.length,
      firstActions: group.filter(a => a.first !== undefined).length,
      completed,
      abandoned,
      pending,
      completionRate: pending ? null : completed / group.length,
      withErrors: group.filter(a => a.errors.size > 0).length,
      errors: group.reduce((sum, a) => sum + a.errors.size, 0),
      medianMs: median(times),
    };
  });
  return { tasks, themeChanges };
}
