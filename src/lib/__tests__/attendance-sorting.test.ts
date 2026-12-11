import { describe, expect, it } from "vitest";
import {
  hasTeamHighlight,
  isParticipantTeamMember,
  sortByTeamMemberFirst,
  type TeamMembershipLookup,
} from "@/lib/attendance-sorting";

const lookup: TeamMembershipLookup = {
  ownerId: "owner-1",
  staffIds: new Set(["staff-1"]),
  memberIds: new Set(["member-1", "member-2"]),
  rosterEmails: new Set(["invited.member@example.com"]),
};

describe("isParticipantTeamMember", () => {
  it("recognizes owner, staff, and roster userIds as team members", () => {
    expect(isParticipantTeamMember({ userId: "owner-1" }, lookup)).toBe(true);
    expect(isParticipantTeamMember({ userId: "staff-1" }, lookup)).toBe(true);
    expect(isParticipantTeamMember({ userId: "member-1" }, lookup)).toBe(true);
  });

  it("recognizes invited roster emails (case-insensitive) as team members", () => {
    expect(
      isParticipantTeamMember(
        { email: "  Invited.Member@Example.com " },
        lookup,
      ),
    ).toBe(true);
  });

  it("returns false for external guests and non-roster users", () => {
    expect(
      isParticipantTeamMember(
        { userId: "guest-user-9", email: "guest@example.com" },
        lookup,
      ),
    ).toBe(false);
    expect(isParticipantTeamMember({}, lookup)).toBe(false);
  });
});

describe("sortByTeamMemberFirst", () => {
  it("places team members before non-members while keeping relative order", () => {
    const input = [
      { id: "g1", isTeamMember: false },
      { id: "m1", isTeamMember: true },
      { id: "g2", isTeamMember: false },
      { id: "m2", isTeamMember: true },
      { id: "g3" },
    ];

    expect(sortByTeamMemberFirst(input).map(item => item.id)).toEqual([
      "m1",
      "m2",
      "g1",
      "g2",
      "g3",
    ]);
  });

  it("orders owner/staff before regular team members and guests", () => {
    const input = [
      { id: "guest", isTeamMember: false },
      { id: "member", isTeamMember: true },
      { id: "staff", isTeamMember: true, isTeamStaff: true },
      { id: "owner", isTeamMember: true, isTeamOwner: true },
    ];

    expect(sortByTeamMemberFirst(input).map(item => item.id)).toEqual([
      "staff",
      "owner",
      "member",
      "guest",
    ]);
  });
});

describe("hasTeamHighlight", () => {
  it("highlights only team owner and staff, never regular athletes or guests", () => {
    expect(hasTeamHighlight({ isTeamOwner: true })).toBe(true);
    expect(hasTeamHighlight({ isTeamStaff: true })).toBe(true);
    expect(hasTeamHighlight({ staffTitle: "coach" })).toBe(true);
    expect(hasTeamHighlight({ role: "owner" })).toBe(true);
    expect(hasTeamHighlight({ role: "player", staffTitle: null })).toBe(false);
    expect(hasTeamHighlight({})).toBe(false);
  });
});
