import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { arenaLog, startArenaAnalytics } from "./arena-analytics";
import { createTaskTracker, viewportClass } from "./arena-task";

const fake = vi.hoisted(() => ({
  init: vi.fn(),
  stop: vi.fn(async () => {}),
  create: vi.fn(),
  log: vi.fn(),
  options: vi.fn(),
}));
vi.mock("@statsig/react-bindings", () => ({
  StatsigClient: class {
    constructor(...args: unknown[]) {
      fake.create(...args);
    }
    initializeAsync = fake.init;
    updateRuntimeOptions = fake.options;
    logEvent = fake.log;
    shutdown = fake.stop;
  },
}));

const sample = {
  theme: "light",
  preference: "system",
  viewport: "medium",
  attempt: crypto.randomUUID(),
  task: "attendance",
};
let stored = true;
beforeEach(() => {
  vi.clearAllMocks();
  stored = true;
  fake.init.mockResolvedValue({ success: true });
  vi.stubGlobal("window", {
    localStorage: {
      getItem: () =>
        JSON.stringify({
          version: 2,
          status: "custom",
          timestamp: new Date().toISOString(),
          settings: { functional: true, analytics: stored, marketing: false },
        }),
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("consented Arena measurements", () => {
  it("neither starts nor generates a user for a missing key or declined consent", () => {
    startArenaAnalytics("test", () => false, vi.fn());
    startArenaAnalytics("", () => true, vi.fn());
    stored = false;
    startArenaAnalytics("test", () => true, vi.fn());
    expect(fake.create).not.toHaveBeenCalled();
  });
  it("revokes during initialization and never replays to another session", async () => {
    const ready = vi.fn();
    const end = startArenaAnalytics("test", () => true, ready);
    end();
    await Promise.resolve();
    expect(ready).not.toHaveBeenCalled();
    const close = startArenaAnalytics("test", () => true, ready);
    await Promise.resolve();
    const log = ready.mock.calls[0][0];
    const [, user, options] = fake.create.mock.calls[1];
    expect(options).toMatchObject({
      disableStorage: true,
      disableStableID: true,
      includeCurrentPageUrlWithEvents: false,
      enableCookies: false,
    });
    expect(user.userID).not.toBe(fake.create.mock.calls[0][1].userID);
    log("arena_task", "started", sample);
    stored = false;
    log("arena_task", "completed", sample);
    close();
    stored = true;
    log("arena_task", "completed", sample);
    expect(fake.log).toHaveBeenCalledTimes(1);
    expect(fake.stop).toHaveBeenCalledTimes(2);
    await expect(
      options.networkConfig.networkOverrideFunc("https://example.invalid", {}),
    ).rejects.toThrow("disabled");
  });
  it("blocks on failed initialization and on unreachable storage", async () => {
    fake.init.mockResolvedValueOnce({ success: false });
    const ready = vi.fn();
    startArenaAnalytics("test", () => true, ready);
    await Promise.resolve();
    vi.stubGlobal("window", {
      get localStorage() {
        throw new Error("blocked");
      },
    });
    startArenaAnalytics("test", () => true, ready);
    expect(ready).not.toHaveBeenCalled();
    expect(fake.create).toHaveBeenCalledTimes(1);
  });
  it("accepts only the task and intentional theme schema", () => {
    const log = arenaLog({ logEvent: fake.log }, () => true);
    log("arena_task", "started", {
      ...sample,
      payment_id: "3",
      value: "12",
      name: "no",
    });
    log("arena_task", "started", { ...sample, task: "/arena/test" });
    log("arena_task", "completed", { ...sample, attempt: "42" });
    log("arena_theme_changed", "system", sample);
    log("other", "started", sample);
    log("arena_theme_changed", "dark", sample);
    expect(fake.log.mock.calls).toEqual([
      ["arena_task", "started", sample],
      [
        "arena_theme_changed",
        "dark",
        { theme: "light", viewport: "medium", preference: "system" },
      ],
    ]);
    expect([320, 767, 768, 1023, 1024, 1440].map(viewportClass)).toEqual([
      "small",
      "small",
      "medium",
      "medium",
      "large",
      "large",
    ]);
  });
  it("counts a logical attempt once under repeated rendering", () => {
    const track = createTaskTracker();
    const log = arenaLog({ logEvent: fake.log }, () => true);
    for (const stage of [
      "started",
      "started",
      "first_action",
      "first_action",
      "completed",
      "completed",
    ] as const) {
      track.record(stage, true, attempt =>
        log("arena_task", stage, { ...sample, attempt }),
      );
    }
    expect(fake.log.mock.calls.map(x => x[1])).toEqual([
      "started",
      "first_action",
      "completed",
    ]);
    expect(new Set(fake.log.mock.calls.map(x => x[2].attempt))).toHaveLength(1);
  });
});
