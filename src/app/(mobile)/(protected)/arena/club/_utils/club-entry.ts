/**
 * Decides where the "Clube" entry point leads for the active team. Pure and
 * presentation-only: every action behind it is authorized on the server.
 */
export interface ClubEntryClub {
  id: number;
  name: string;
  role: "admin" | "member";
  ownedTeams: { id: number }[];
}

export interface ClubEntryTeam {
  id: number;
  name: string;
  ownerId: string | null;
  clubId: number | null;
}

export interface ClubLink {
  id: number;
  name: string;
}

export type ClubEntryDecision =
  | { kind: "club"; clubId: number }
  | {
      kind: "create";
      teamId: number;
      teamName: string;
      /** Clubs the caller administers: the free team can join one of them. */
      joinableClubs: ClubLink[];
      /** Every club the caller belongs to, to open it instead. */
      myClubs: ClubLink[];
    }
  | { kind: "none"; reason: "noTeam" | "notOwner" | "noAccess" };

export function decideClubEntry({
  clubs,
  archivedClubs,
  activeTeam,
  userId,
}: {
  clubs: readonly ClubEntryClub[];
  archivedClubs?: readonly ClubEntryClub[];
  activeTeam: ClubEntryTeam | null;
  userId: string | null;
}): ClubEntryDecision {
  if (activeTeam) {
    // A transfer can leave the team owner without membership of its club.
    // Only navigate to a matching membership returned by the server.
    if (activeTeam.clubId !== null) {
      const matches = (club: ClubEntryClub) => club.id === activeTeam.clubId;
      const linked = clubs.find(matches) ?? archivedClubs?.find(matches);
      return linked
        ? { kind: "club", clubId: linked.id }
        : { kind: "none", reason: "noAccess" };
    }
    const clubOfTeam = clubs.find(club =>
      club.ownedTeams.some(team => team.id === activeTeam.id),
    );
    if (clubOfTeam) return { kind: "club", clubId: clubOfTeam.id };
    const archivedClubOfTeam = archivedClubs?.find(club =>
      club.ownedTeams.some(team => team.id === activeTeam.id),
    );
    if (archivedClubOfTeam) {
      return { kind: "club", clubId: archivedClubOfTeam.id };
    }
    if (userId && activeTeam.ownerId === userId) {
      return {
        kind: "create",
        teamId: activeTeam.id,
        teamName: activeTeam.name,
        joinableClubs: clubs
          .filter(club => club.role === "admin")
          .map(({ id, name }) => ({ id, name })),
        myClubs: clubs.map(({ id, name }) => ({ id, name })),
      };
    }
  }
  if (clubs.length > 0) return { kind: "club", clubId: clubs[0].id };
  return { kind: "none", reason: activeTeam ? "notOwner" : "noTeam" };
}
