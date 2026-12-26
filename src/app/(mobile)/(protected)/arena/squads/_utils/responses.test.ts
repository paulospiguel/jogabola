import { describe, expect, it } from "vitest";
import { responseKey, summarizeResponses } from "./responses";

describe("response history", () => {
  it("counts legacy and current declines and keeps unknown states separate", () => {
    const { counts, total, rate } = summarizeResponses(
      [
        "unavailable",
        "refused",
        "rejected",
        "confirmed",
        "cancelled",
        "canceled",
        "unexpected",
        "pending",
        "reserve",
      ].map(status => ({ status })),
    );
    expect(counts).toEqual({
      refused: 3,
      confirmed: 1,
      cancelled: 2,
      pending: 1,
      reserve: 1,
      unknown: 1,
    });
    expect(total).toBe(6);
    expect(rate).toBe(17);
  });
  it("does not turn absent data into a zero or an outstanding response", () => {
    expect(responseKey("other")).toBe("unknown");
    expect(summarizeResponses([{ status: "cancelled" }]).rate).toBeNull();
  });
});
