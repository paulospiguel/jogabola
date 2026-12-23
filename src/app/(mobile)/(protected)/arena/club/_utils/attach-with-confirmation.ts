import { attachTeamToClub, listMyClubs } from "@/actions/clubs.actions";

type Request = { teamId: number; clubId: number; expectedAccountId: string };

// A racing submission or a lost response can hide a committed link.
// Confirm ownership in the requested club with one fresh, scoped read.
// Never issue a second write or disclose a different destination.
export async function attachWithConfirmation(input: Request) {
  const result = await attachTeamToClub(input).catch(() => null);
  if (
    result &&
    (result.success || result.error.code !== "TEAM_ALREADY_IN_CLUB")
  )
    return result;
  const clubs = await listMyClubs({
    expectedAccountId: input.expectedAccountId,
  }).catch(() => null);
  if (
    clubs?.success &&
    clubs.data.some(
      club =>
        club.id === input.clubId &&
        club.ownedTeams.some(team => team.id === input.teamId),
    )
  ) {
    return {
      success: true as const,
      data: { clubId: input.clubId, teamId: input.teamId },
    };
  }
  if (!result) throw new Error("Unconfirmed association");
  return result;
}
