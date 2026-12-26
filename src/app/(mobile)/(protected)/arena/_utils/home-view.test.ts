import { describe, expect, it } from "vitest";
import { matchReplies, nextDate, sameWeek } from "./home-view";

const me = { id: "a", name: "Ana", role: "player" };
const other = { ...me, id: "b", name: "Rui", status: "pending" };
const roster = {
  confirmed: [],
  reserves: [],
  pending: [other],
  isLoading: false,
  isRosterHidden: false,
  error: null,
};
describe("matchReplies", () => {
  it.each([
    { isLoading: true },
    { isRosterHidden: true },
    { error: new Error("offline") },
  ])("hides unreliable data %o", state => {
    expect(matchReplies({ ...roster, ...state }, me.id)).toBeNull();
  });
  it.each([
    "cancelled",
    "canceled",
    "unavailable",
    "rejected",
    "refused",
  ])("recognises absence %s", status => {
    expect(
      matchReplies({ ...roster, pending: [other, { ...me, status }] }, me.id),
    ).toEqual({ status: "declined", confirmed: 0, pending: 1 });
  });
  it("counts explicit invitations and preserves the personal response", () => {
    expect(matchReplies(roster, me.id)?.status).toBeNull();
    expect(matchReplies(roster, other.id)?.status).toBe("pending");
    expect(matchReplies({ ...roster, confirmed: [me] }, me.id)).toEqual({
      status: "answered",
      confirmed: 1,
      pending: 1,
    });
    expect(matchReplies({ ...roster, reserves: [me] }, me.id)?.status).toBe(
      "reserve",
    );
  });
});
describe("calendar", () => {
  it("starts a week on Monday, even across a year boundary", () => {
    const sunday = new Date(2027, 0, 3, 21);
    expect(sameWeek(new Date(2026, 11, 28), sunday)).toBe(true);
    expect(sameWeek(new Date(2027, 0, 4), sunday)).toBe(false);
    expect(nextDate(sunday, "pt", true)).toBe("Dom 3 · 21:00");
    expect(nextDate(sunday, "pt", false)).toBe("Dom 3 jan · 21:00");
  });
});
