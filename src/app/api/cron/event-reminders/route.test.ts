import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  flush: vi.fn(),
  remind: vi.fn(),
  ping: vi.fn(),
  capture: vi.fn(),
}));
vi.mock("@sentry/nextjs", () => ({ captureException: mocks.capture }));
vi.mock("@/db/client", () => ({
  db: {
    query: {
      matchSessions: { findMany: async () => [{ id: 1 }, { id: 2 }] },
    },
  },
}));
vi.mock("@/db/queries/team-membership-invitations", () => ({
  redactExpiredMembershipInvitations: async () => undefined,
}));
vi.mock("@/lib/callup-email-delivery", () => ({
  flushCallupEmails: mocks.flush,
}));
vi.mock("@/lib/cron-auth", () => ({ isAuthorizedCron: () => true }));
vi.mock("@/lib/cron-reminders", () => ({
  sendEventReminderCron: mocks.remind,
}));
vi.mock("@/lib/heartbeat", () => ({ pingHeartbeat: mocks.ping }));

import { GET } from "./route";

const call = async () =>
  (await GET(new Request("http://localhost/api/cron/event-reminders"))).json();

afterEach(() => vi.resetAllMocks());

describe("event reminders cron", () => {
  it("still reminds when the callup queue and one event break", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    mocks.flush.mockRejectedValue(new Error("queue"));
    mocks.remind
      .mockRejectedValueOnce(new Error("event"))
      .mockResolvedValueOnce({ sent: 3, skipped: 0, failed: 0 });

    expect(await call()).toMatchObject({ ok: true, sent: 3, failed: 1 });
    expect(mocks.remind).toHaveBeenCalledTimes(2);
    expect(mocks.capture).toHaveBeenCalledTimes(2);
    expect(mocks.ping).toHaveBeenCalledWith("event-reminders", true);
  });

  it("reports an outage when nothing could be delivered", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    mocks.flush.mockResolvedValue({ sent: 0, failed: 2 });
    mocks.remind.mockResolvedValue({ sent: 0, skipped: 0, failed: 1 });

    expect(await call()).toMatchObject({ ok: false });
    expect(mocks.ping).toHaveBeenCalledWith("event-reminders", false);
  });
});
