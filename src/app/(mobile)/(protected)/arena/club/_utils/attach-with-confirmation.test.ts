import { beforeEach, describe, expect, it, vi } from "vitest";
import { attachTeamToClub, listMyClubs } from "@/actions/clubs.actions";
import { attachWithConfirmation } from "./attach-with-confirmation";

vi.mock("@/actions/clubs.actions", () => ({
  attachTeamToClub: vi.fn(),
  listMyClubs: vi.fn(),
}));
const input = { teamId: 4, clubId: 5, expectedAccountId: "owner" };
const conflict = {
  success: false as const,
  error: { code: "TEAM_ALREADY_IN_CLUB" },
};
const membership = (id: number) => ({
  success: true as const,
  data: [
    {
      id,
      name: "Club",
      role: "admin" as const,
      isOwner: true,
      archivedAt: null,
      ownedTeams: [{ id: 4, name: "Team" }],
      fixtureTeams: [],
    },
  ],
});
beforeEach(() => vi.resetAllMocks());
describe("association reconciliation", () => {
  it.each([
    "lost",
    "conflict",
  ])("reads once and confirms an existing link after %s", async cause => {
    if (cause === "lost")
      vi.mocked(attachTeamToClub).mockRejectedValueOnce(new Error("network"));
    else vi.mocked(attachTeamToClub).mockResolvedValueOnce(conflict);
    vi.mocked(listMyClubs).mockResolvedValueOnce(membership(5));
    expect(await attachWithConfirmation(input)).toEqual({
      success: true,
      data: { teamId: 4, clubId: 5 },
    });
    expect(attachTeamToClub).toHaveBeenCalledTimes(1);
    expect(listMyClubs).toHaveBeenCalledWith({ expectedAccountId: "owner" });
  });
  it("keeps a different club private and does not retry the write", async () => {
    vi.mocked(attachTeamToClub).mockResolvedValueOnce(conflict);
    vi.mocked(listMyClubs).mockResolvedValueOnce(membership(6));
    expect(await attachWithConfirmation(input)).toEqual(conflict);
    expect(attachTeamToClub).toHaveBeenCalledTimes(1);
  });
  it("does not override an account or permission error", async () => {
    const denied = { success: false as const, error: { code: "UNAUTHORIZED" } };
    vi.mocked(attachTeamToClub).mockResolvedValueOnce(denied);
    expect(await attachWithConfirmation(input)).toEqual(denied);
    expect(listMyClubs).not.toHaveBeenCalled();
  });
});
