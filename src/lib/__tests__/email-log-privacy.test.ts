import { afterEach, describe, expect, it, vi } from "vitest";

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("email logging", () => {
  it("records delivery IDs and enumerated errors only", async () => {
    vi.stubEnv("RESEND_API_KEY", "synthetic-email-provider-key");
    vi.resetModules();
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { sendAuthOtp } = await import("@/lib/email");

    send.mockResolvedValueOnce({ data: { id: "delivery-1" }, error: null });
    await expect(
      sendAuthOtp("athlete@example.test", "937461"),
    ).resolves.toMatchObject({
      success: true,
    });
    expect(info).toHaveBeenCalledExactlyOnceWith("[email] delivered", {
      id: "delivery-1",
    });

    send.mockResolvedValueOnce({
      data: null,
      error: {
        name: "test_error",
        message: "Failed to send 937461 to athlete@example.test",
      },
    });
    await expect(
      sendAuthOtp("athlete@example.test", "937461"),
    ).resolves.toMatchObject({
      success: false,
    });
    expect(error).toHaveBeenCalledExactlyOnceWith("[email] delivery failed", {
      code: "EMAIL_SEND_FAILED",
    });
  });
});
