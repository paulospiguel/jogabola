import { afterEach, describe, expect, it, vi } from "vitest";
import { subscribeToEventChat } from "./use-event-chat";

// `use-event-chat.ts` imports server actions that transitively load `@/db/client`,
// which throws when DATABASE_URL is absent in unit tests.
vi.mock("@/actions/event-chat.actions", () => ({
  censorMessage: vi.fn(),
  deleteMyMessage: vi.fn(),
  getEventMessages: vi.fn(),
  sendEventMessage: vi.fn(),
  uncensorMessage: vi.fn(),
}));

describe("subscribeToEventChat", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("handles immediate cleanup on real Ably.Realtime without unhandled Connection closed rejections", async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason);
    };
    process.on("unhandledRejection", onUnhandled);

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const cleanup = subscribeToEventChat(42, vi.fn());
      cleanup();

      // Flush microtasks and nextTick so Ably's async transitions settle.
      await new Promise(resolve => setTimeout(resolve, 25));

      expect(unhandled).toEqual([]);
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", onUnhandled);
    }
  });
});
