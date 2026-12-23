import { describe, expect, it } from "vitest";
import {
  creationInput,
  draftKey,
  feeInCents,
  newCallup,
  validSchedule,
} from "./event-creation";

describe("call-up draft and review", () => {
  it("isolates accounts and teams", () => {
    expect(draftKey("a", 1)).not.toEqual(draftKey("b", 1));
    expect(draftKey("a", 1)).not.toEqual(draftKey("a", 2));
  });
  it("keeps the same attempt, invitations and fee without rewriting payment settings", () => {
    const form = {
      ...newCallup(),
      title: " Match ",
      location: " Pitch ",
      priceCents: 725,
    };
    const input = creationInput(form, 9, ["p"], "attempt");
    expect(input).toMatchObject({
      title: "Match",
      location: "Pitch",
      teamId: 9,
      requestId: "attempt",
      priceCents: 725,
      invitedPlayers: [{ id: "p" }],
    });
    expect(input).not.toHaveProperty("mbwayEnabled");
    expect(input).not.toHaveProperty("mbwayPhone");
    expect(creationInput(form, 9, ["p"], "attempt")).toEqual(input);
  });
  it("does not submit an expired draft, a zero length range or an open-ended series", () => {
    const form = newCallup();
    expect(validSchedule(form)).toBe(true);
    expect(validSchedule(form, Number(form.startDate))).toBe(false);
    expect(
      validSchedule({
        ...form,
        scheduleType: "range",
        endDate: form.startDate,
      }),
    ).toBe(false);
    expect(
      validSchedule({
        ...form,
        scheduleType: "recurring",
        recurrence: "weekly",
      }),
    ).toBe(false);
  });
  it("recognises exact cents and rejects malformed fees instead of silently publishing a different price", () => {
    expect(feeInCents("7,25")).toBe(725);
    expect(feeInCents("7.5€")).toBe(750);
    expect(feeInCents("")).toBe(0);
    for (const text of ["-5", "1.2.3", "1,222", "free", "999999999"])
      expect(feeInCents(text)).toBeNull();
  });
});
