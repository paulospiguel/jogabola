import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  batches: [] as unknown[][],
  send: vi.fn(),
}));

vi.mock("@/db/client", () => {
  const query = {
    from: () => query,
    innerJoin: () => query,
    leftJoin: () => query,
    where: () => query,
    orderBy: () => query,
    limit: async () => state.batches.shift() ?? [],
  };
  return {
    db: {
      select: () => query,
      update: () => ({
        set: () => ({
          where: () =>
            Object.assign(Promise.resolve(), {
              returning: async () => [{ id: "lease" }],
            }),
        }),
      }),
    },
  };
});
vi.mock("@/lib/email", () => ({ sendTransactionalEmail: state.send }));
vi.mock("@/lib/team-authz", () => ({
  accessCan: () => true,
  getTeamAccess: async () => ({}),
}));
vi.mock("@/lib/callup-messages", () => ({
  callupText: async () => ({
    t: (key: string) => key,
    title: "Title",
    message: "Message",
    when: "When",
  }),
}));

import { flushCallupEmails } from "@/lib/callup-email-delivery";

const startsAt = new Date(Date.now() + 86_400_000);
const batch = (size: number, name: string) =>
  Array.from({ length: size }, (_, index) => ({
    delivery: {
      id: `${name}-${index}`,
      kind: "invitation",
      attempts: 0,
      firstAttemptAt: null,
      requestedBy: "coach",
    },
    status: "pending",
    guestEmail: null,
    accountEmail: `${name}-${index}@example.test`,
    notificationsEnabled: true,
    locale: "pt",
    archivedAt: null,
    event: {
      id: 1,
      teamId: 1,
      shareToken: "token",
      location: "Campo",
      status: "scheduled",
      startsAt,
      endsAt: null,
    },
  }));

beforeEach(() => {
  state.batches = [];
  state.send.mockReset().mockResolvedValue({ success: true });
});

describe("callup email queue", () => {
  it("empties a queue longer than one batch", async () => {
    state.batches = [batch(40, "a"), batch(7, "b")];
    expect(await flushCallupEmails()).toEqual({ sent: 47, failed: 0 });
  });

  it("keeps sending after one delivery breaks, without repeating it", async () => {
    state.batches = [batch(40, "a"), batch(40, "a")];
    state.send.mockRejectedValueOnce(new Error("broken template"));
    expect(await flushCallupEmails()).toEqual({ sent: 39, failed: 1 });
    expect(state.send).toHaveBeenCalledTimes(40);
  });
});
