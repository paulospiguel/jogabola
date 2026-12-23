import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The dashboard switches branch (empty state → skeleton → main view) when the
 * first team is created and becomes active. CreateTeamSheet must be the first
 * child of every branch's root fragment so React keeps the same instance and
 * its post-create athlete prompt state. No DOM test environment exists, so
 * this guards the structure at source level.
 */
const source = readFileSync(
  resolve(
    __dirname,
    "../../app/(mobile)/(protected)/arena/_components/arena-dashboard.tsx",
  ),
  "utf8",
);

describe("arena dashboard CreateTeamSheet mount", () => {
  it("creates the sheet element in exactly one place", () => {
    expect(source.match(/<CreateTeamSheet\b/g)).toHaveLength(1);
  });

  it("renders it first in each branch's root fragment", () => {
    const branchReturns = source.match(/return \(\s*<>\s*\{createTeamSheet\}/g);
    expect(branchReturns).toHaveLength(3);
    expect(source).not.toMatch(/return <DashboardSkeleton \/>/);
  });
});

describe("profile and team sheets", () => {
  const arena = resolve(__dirname, "../../app/(mobile)/(protected)/arena");
  const profile = readFileSync(
    resolve(arena, "profile/_components/profile-teams.tsx"),
    "utf8",
  );
  it("keeps the first-team prompt mounted as the server refreshes the profile", () => {
    expect(profile.match(/<CreateTeamSheet\b/g)).toHaveLength(1);
    expect(profile.match(/return \(\s*<>\s*\{createTeamSheet\}/g)).toHaveLength(
      2,
    );
    const prompt = readFileSync(
      resolve(__dirname, "../../components/arena/athlete-prompt-step.tsx"),
      "utf8",
    );
    expect(prompt).toMatch(/<BottomSheet\s+title=/);
  });
  it("uses the owner quota, links to plans and does not expose backend codes", () => {
    const sheet = readFileSync(
      resolve(__dirname, "../../components/arena/create-team-sheet.tsx"),
      "utf8",
    );
    expect(sheet).toContain("canCreateTeam");
    expect(sheet).not.toContain("myTeams.length");
    expect(sheet).toContain('code === "PLAN_LIMIT_REACHED"');
    expect(sheet).toContain('href="/pricing"');
    expect(sheet).not.toContain("result.error.message");
  });
  it("switches the server session to the displayed team before opening staff", () => {
    const team = readFileSync(
      resolve(arena, "team/_components/team-profile-view.tsx"),
      "utf8",
    );
    expect(team).toMatch(
      /await selectTeamForNavigation\(team\.id, accountId\)\)\s*\{\s*router.push\("\/arena\/staff"\)/,
    );
    expect(team).not.toContain('href="/arena/staff"');
    expect(team).toMatch(/canAccessStaff\s*=\s*!isArchived/);
    expect(team).toContain('"overview.staffReadOnly"');
    expect(team).toContain("(!isArchived || team.clubId != null)");
    const page = readFileSync(resolve(arena, "team/page.tsx"), "utf8");
    expect(page).toContain(
      "<LockedTeamProvider teamId={status.team.id} teamName={status.team.name}>",
    );
  });
  it("describes loss of access before removal and uses the danger contrast token", () => {
    const member = readFileSync(
      resolve(arena, "staff/_components/staff-member-sheet.tsx"),
      "utf8",
    );
    const action = readFileSync(
      resolve(arena, "squads/player/[id]/_components/staff-action.tsx"),
      "utf8",
    );
    expect(member.match(/demoteDialog\.descriptionNotAthlete/g)).toHaveLength(
      2,
    );
    for (const text of [member, action])
      expect(text).toContain("bg-arena-danger text-arena-on-primary");
  });
});
