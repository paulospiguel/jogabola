import { afterEach, describe, expect, it } from "vitest";
import { getHeartbeatUrl } from "../heartbeat";
import { scrubEvent } from "../sentry-options";

afterEach(() => {
  delete process.env.HEARTBEAT_URL_EVENT_REMINDERS;
});

describe("heartbeat", () => {
  it("sem URL não faz nada", () => {
    expect(getHeartbeatUrl("event-reminders", true)).toBeNull();
  });
  it("usa /fail quando o cron falha", () => {
    process.env.HEARTBEAT_URL_EVENT_REMINDERS =
      "https://uptime.betterstack.com/api/v1/heartbeat/abc";
    expect(getHeartbeatUrl("event-reminders", true)).toBe(
      "https://uptime.betterstack.com/api/v1/heartbeat/abc",
    );
    expect(getHeartbeatUrl("event-reminders", false)).toBe(
      "https://uptime.betterstack.com/api/v1/heartbeat/abc/fail",
    );
  });
  it("recusa URLs http", () => {
    process.env.HEARTBEAT_URL_EVENT_REMINDERS = "http://x.test/a";
    expect(getHeartbeatUrl("event-reminders", true)).toBeNull();
  });
});

describe("sentry scrub", () => {
  it("remove e-mail, cookies e corpo do pedido", () => {
    const out = scrubEvent({
      type: undefined,
      user: { id: "u1", email: "a@b.pt", ip_address: "1.1.1.1" },
      request: { cookies: { s: "x" }, headers: { a: "b" }, data: "x" },
    });
    expect(out.user).toEqual({ id: "u1" });
    expect(out.request?.cookies).toBeUndefined();
    expect(out.request?.data).toBeUndefined();
  });
});
