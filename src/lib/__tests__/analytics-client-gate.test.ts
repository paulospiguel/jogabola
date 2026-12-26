import { describe, expect, it, vi } from "vitest";
import {
  applyAnalyticsConsent,
  createConsentGatedLogger,
} from "@/lib/analytics-client-gate";

describe("analytics client fail-closed gate", () => {
  it("isolates provider failures from the completed action", async () => {
    const client = {
      logEvent: vi
        .fn()
        .mockImplementationOnce(() => {
          throw new Error("offline");
        })
        .mockRejectedValueOnce(new Error("offline")),
    };
    const logEvent = createConsentGatedLogger(
      { current: true },
      { current: client },
    );
    expect(() => logEvent("onboarding_role_selected")).not.toThrow();
    expect(() => logEvent("onboarding_role_selected")).not.toThrow();
    await Promise.resolve();
    expect(client.logEvent).toHaveBeenCalledTimes(2);
  });

  it("blocks a stale log callback immediately when consent is revoked", () => {
    const consentRef = { current: true };
    const client = { logEvent: vi.fn() };
    const clientRef = { current: client };
    const logEvent = createConsentGatedLogger(consentRef, clientRef);

    consentRef.current = false;
    logEvent("stale_event");

    expect(client.logEvent).not.toHaveBeenCalled();
  });

  it("updates the consent ref before scheduling React state", () => {
    const consentRef = { current: true };
    const commitState = vi.fn(() => {
      expect(consentRef.current).toBe(false);
    });

    applyAnalyticsConsent(consentRef, false, commitState);

    expect(commitState).toHaveBeenCalledWith(false);
  });

  it("blocks logging when the lifecycle failure handler revokes consent", () => {
    const consentRef = { current: true };
    const client = { logEvent: vi.fn() };
    const logEvent = createConsentGatedLogger(consentRef, { current: client });

    applyAnalyticsConsent(consentRef, false, vi.fn());
    logEvent("event_after_failure");

    expect(client.logEvent).not.toHaveBeenCalled();
  });
});
