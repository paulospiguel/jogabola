import { afterEach, describe, expect, it, vi } from "vitest";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

const limited = {
  data: null,
  error: { name: "rate_limit_exceeded", message: "Too many requests." },
};

async function sendOne() {
  vi.stubEnv("RESEND_API_KEY", "synthetic-email-provider-key");
  vi.resetModules();
  const { sendTransactionalEmail } = await import("@/lib/email");
  const delivery = sendTransactionalEmail({
    to: "athlete@example.test",
    subject: "Subject",
    html: "<p>Text</p>",
    idempotencyKey: "key-1",
  });
  await vi.runAllTimersAsync();
  return delivery;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  send.mockReset();
});

describe("provider rate limit", () => {
  it("repeats a refused request with the same key", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "info").mockImplementation(() => {});
    send
      .mockResolvedValueOnce(limited)
      .mockResolvedValueOnce({ data: { id: "delivery-1" }, error: null });

    await expect(sendOne()).resolves.toMatchObject({ success: true });
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[1]).toEqual(send.mock.calls[0]);
  });

  it("gives up after two repeats and never repeats other errors", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
    send.mockResolvedValue(limited);
    await expect(sendOne()).resolves.toMatchObject({ success: false });
    expect(send).toHaveBeenCalledTimes(3);

    send.mockReset();
    send.mockResolvedValue({
      data: null,
      error: { name: "validation_error", message: "Invalid address" },
    });
    await expect(sendOne()).resolves.toMatchObject({ success: false });
    expect(send).toHaveBeenCalledTimes(1);
  });
});
