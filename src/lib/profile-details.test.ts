import { describe, expect, it } from "vitest";
import { extractAthleteProfileDetails } from "./profile-details";

describe("extractAthleteProfileDetails", () => {
  it("only exposes recognised fields and leaves legacy metadata untouched", () => {
    const metadata = Object.freeze({
      avatarConfig: { kit: "k1" },
      shirtNumber: 8,
      preferredFoot: "both",
      nationality: "PT",
    });
    const details = extractAthleteProfileDetails(metadata);
    expect(details).toMatchObject({
      shirtNumber: 8,
      preferredFoot: "both",
      nationality: "pt",
    });
    expect(details).not.toHaveProperty("avatarConfig");
    expect(metadata.avatarConfig).toEqual({ kit: "k1" });
  });
});
