import { afterEach, describe, expect, it, vi } from "vitest";
import { chatRefreshInterval, subscribeToEventChat } from "./use-event-chat";

vi.mock("@/actions/event-chat.actions", () => ({}));
const ably = vi.hoisted(() => {
  const connection = { state: "connecting", on: vi.fn(), off: vi.fn() };
  const channel = {
    state: "attaching",
    on: vi.fn(),
    off: vi.fn(),
    subscribe: vi.fn(),
    unsubscribe: vi.fn(),
  };
  return { connection, channel, close: vi.fn() };
});
vi.mock("ably", () => ({
  Realtime: class {
    connection = ably.connection;
    channels = { get: () => ably.channel };
    close = ably.close;
  },
}));

describe("event chat recovery", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });
  it("reconciles missed changes on reattach and ignores callbacks after cleanup", () => {
    const refresh = vi.fn(),
      report = vi.fn();
    const dispose = subscribeToEventChat(42, refresh, report);
    const connectionChanged = ably.connection.on.mock.calls[0][0];
    const channelChanged = ably.channel.on.mock.calls[0][0];
    const update = ably.channel.subscribe.mock.calls[0][1];
    ably.connection.state = "connected";
    ably.channel.state = "attached";
    channelChanged();
    expect(report).toHaveBeenLastCalledWith("live");
    expect(refresh).toHaveBeenCalledTimes(1);
    ably.connection.state = "disconnected";
    connectionChanged();
    expect(report).toHaveBeenLastCalledWith("delayed");
    ably.connection.state = "connected";
    connectionChanged();
    update();
    expect(refresh).toHaveBeenCalledTimes(3);
    dispose();
    update();
    channelChanged();
    expect(ably.connection.off).toHaveBeenCalledWith(connectionChanged);
    expect(ably.channel.off).toHaveBeenCalledWith(channelChanged);
    expect(ably.close).toHaveBeenCalledOnce();
    expect(refresh).toHaveBeenCalledTimes(3);
  });
  it("falls back on a rejected attachment without logging the provider error", async () => {
    ably.channel.subscribe.mockRejectedValueOnce(new Error("provider details"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const report = vi.fn();
    const dispose = subscribeToEventChat(42, vi.fn(), report);
    await Promise.resolve();
    expect(report).toHaveBeenCalledWith("delayed");
    expect(log).toHaveBeenCalledWith("event-chat: subscription failed", {
      name: "Error",
    });
    dispose();
  });
  it("reconciles even without a publish, speeds up after failures and stops on denial", () => {
    expect(chatRefreshInterval("live", false, false)).toBe(60000);
    expect(chatRefreshInterval("live", false, true)).toBe(15000);
    expect(chatRefreshInterval("delayed", false, false)).toBe(15000);
    expect(chatRefreshInterval("delayed", true, false)).toBe(false);
  });
});
