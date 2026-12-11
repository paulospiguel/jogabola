export interface TeamMembershipLookup {
  ownerId: string | null;
  staffIds: ReadonlySet<string>;
  memberIds: ReadonlySet<string>;
  rosterEmails: ReadonlySet<string>;
}

export function isParticipantTeamMember(
  participant: { userId?: string | null; email?: string | null },
  lookup: TeamMembershipLookup,
): boolean {
  if (participant.userId) {
    if (
      lookup.ownerId === participant.userId ||
      lookup.staffIds.has(participant.userId) ||
      lookup.memberIds.has(participant.userId)
    ) {
      return true;
    }
  }

  const normalizedEmail = participant.email?.trim().toLowerCase();
  if (normalizedEmail && lookup.rosterEmails.has(normalizedEmail)) {
    return true;
  }

  return false;
}

export function hasTeamHighlight(item: {
  isTeamOwner?: boolean;
  isTeamStaff?: boolean;
  staffTitle?: string | null;
  highlight?: boolean;
  role?: string | null;
}): boolean {
  return Boolean(
    item.isTeamOwner ||
      item.isTeamStaff ||
      item.staffTitle ||
      item.highlight ||
      item.role === "owner",
  );
}

/**
 * Places owner/staff first, then regular team members, then guests/non-members,
 * preserving the relative order within each group.
 */
export function sortByTeamMemberFirst<
  T extends {
    isTeamMember?: boolean;
    isTeamOwner?: boolean;
    isTeamStaff?: boolean;
    staffTitle?: string | null;
    highlight?: boolean;
    role?: string | null;
  },
>(items: readonly T[]): T[] {
  const rank = (item: T) => {
    if (hasTeamHighlight(item)) return 2;
    if (item.isTeamMember) return 1;
    return 0;
  };
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const rankDiff = rank(b.item) - rank(a.item);
      return rankDiff !== 0 ? rankDiff : a.index - b.index;
    })
    .map(entry => entry.item);
}
