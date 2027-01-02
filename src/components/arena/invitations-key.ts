export type InvitationKind = "staff" | "roster";

export const openInvitationsKey = (teamId: number, kind: InvitationKind) => [
  "team-invitations",
  teamId,
  kind,
];
