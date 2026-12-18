import { expect, it } from "vitest";
import { personalResponseLabel } from "./arena-personal-response";

it.each([
  ["confirmed", "presenceConfirmed"],
  ["reserve", "personal.waiting"],
  ["refused", "personal.absent"],
  ["unavailable", "personal.absent"],
  ["rejected", "personal.absent"],
  ["cancelled", "personal.absent"],
  ["canceled", "personal.absent"],
  ["pending", "personal.pending"],
  [null, "personal.pending"],
])("shows the athlete's own response for %s", (status, key) => {
  expect(personalResponseLabel(status)).toBe(key);
});
