import { describe, expect, it } from "vitest";
import {
  filterUnanswered,
  groupResponses,
} from "@/lib/arena-personal-response";
import { waitingBadge } from "./event-roster-utils";

describe("filterUnanswered", () => {
  it("includes only participants who have not responded", () => {
    const participants = [
      { id: "confirmed", status: "confirmed" },
      { id: "reserve", status: "reserve" },
      { id: "pending", status: "pending" },
      { id: "declined", status: "unavailable" },
      { id: "absent", status: "rejected" },
      { id: "cancelled", status: "cancelled" },
    ];

    expect(filterUnanswered(participants)).toEqual([
      { id: "pending", status: "pending" },
    ]);
  });
});

it.each([
  true,
  false,
])("distinguishes refusals from unanswered invitations with pilot %s", enabled => {
  expect(waitingBadge("unavailable", enabled)).toBe("refused");
  expect(waitingBadge("pending", enabled)).toBe("pending");
  expect(waitingBadge("reserve", enabled)).toBe("reserve");
});

it("keeps ambiguous replies and absences out of reminders", () => {
  const pending = { status: "pending" };
  const absent = [
    { status: "refused" },
    { status: "unavailable" },
    { status: "cancelled" },
    { status: "rejected" },
  ];
  const other = [{ status: "maybe" }, { status: "available" }];
  expect(groupResponses([pending, ...absent, ...other])).toEqual({
    unanswered: [pending],
    absent,
    other,
  });
});
