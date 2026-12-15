import { describe, expect, it } from "vitest";
import { filterUnanswered } from "./event-roster-utils";

describe("filterUnanswered", () => {
  it("includes only participants who have not responded", () => {
    const participants = [
      { id: "confirmed", status: "confirmed" },
      { id: "reserve", status: "reserve" },
      { id: "pending", status: "pending" },
      { id: "absent", status: "rejected" },
      { id: "cancelled", status: "cancelled" },
    ];

    expect(filterUnanswered(participants)).toEqual([
      { id: "pending", status: "pending" },
    ]);
  });
});
