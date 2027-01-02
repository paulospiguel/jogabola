import { describe, expect, it } from "vitest";
import {
  clubTeamFollowUpMs,
  type JourneyFact,
  rehearseCohort,
} from "./club-team-cohort";

const start = Date.parse("2026-03-16T00:00:00Z");
const end = start + clubTeamFollowUpMs;
const fact = (order: number) => ({
  at: start,
  order,
  consented: true,
  actor: 1,
});
const path: JourneyFact[] = [
  { ...fact(0), name: "onboarding_completed", role: "captain", intent: "team" },
  { ...fact(1), name: "team_created", team: 1 },
  { ...fact(2), name: "club_created", team: 1 },
  { ...fact(3), name: "team_attached", team: 1 },
  { ...fact(4), name: "event_created", team: 1, callup: 1 },
];
const responded = {
  ...fact(5),
  name: "attendance_confirmed",
  actor: 2,
  callup: 1,
  status: "confirmed",
} as const;
const run = (rows: JourneyFact[]) => rehearseCohort(rows, start, end);
describe("local journey rehearsal", () => {
  it("uses the source order for tied timestamps and rejects ambiguous ordering", () => {
    const rows = [...path, responded];
    expect(run(rows)).toEqual(run([...rows].reverse()));
    expect(run(rows).team).toEqual({
      clicks: 0,
      organisers: 1,
      firstTeams: 1,
      newClubs: 1,
      existingClubs: 0,
      firstCallups: 1,
      firstOther: 1,
    });
    expect(() => run([...rows, { ...responded, order: 1 }])).toThrow(
      "AMBIGUOUS_ORDER",
    );
  });
  it("never joins a public click or an unchosen path to an account", () => {
    const click = {
      name: "landing_cta_clicked",
      intent: "club",
      at: start,
      click: 11,
      consented: true,
    } as const;
    const enrolment = {
      ...fact(3),
      name: "onboarding_completed",
      role: "captain",
      intent: "team",
    } as const;
    const report = run([
      { ...click, order: 1 },
      { ...click, order: 2 },
      enrolment,
      { ...enrolment, order: 4, actor: 2, role: "athlete" },
      { ...enrolment, order: 5, actor: 3, intent: null },
      { ...enrolment, order: 6, actor: 4, consented: false },
      { ...enrolment, order: 7, actor: 5, at: end },
      { ...enrolment, order: 8, actor: 6, at: start - 1 },
      { ...enrolment, order: 9, intent: "club" },
    ]);
    expect(report.club).toMatchObject({ organisers: 0, clicks: 1 });
    expect(report.team).toMatchObject({ organisers: 1, clicks: 0 });
  });
  it("keeps the club association optional and excludes later teams, other authors and later call-ups", () => {
    const report = run([
      path[0],
      path[1],
      path[4],
      { ...fact(5), name: "team_created", team: 2 },
      { ...fact(6), name: "club_created", team: 2 },
      { ...fact(7), name: "team_attached", team: 1, actor: 2 },
      { ...fact(8), name: "event_created", team: 1, callup: 2 },
      { ...responded, order: 9, callup: 2 },
    ]);
    expect(report.team).toMatchObject({
      newClubs: 0,
      existingClubs: 0,
      firstTeams: 1,
      firstCallups: 1,
      firstOther: 0,
    });
  });
  it("recognises the first attachment to an existing club and counts a verified guest only once", () => {
    const guest = { ...responded, name: "guest_rsvp_completed" } as const;
    const result = run([
      path[0],
      path[1],
      path[3],
      path[4],
      guest,
      { ...guest, order: 6 },
    ]);
    expect(result.team).toMatchObject({
      newClubs: 0,
      existingClubs: 1,
      firstOther: 1,
    });
  });
  it.each([
    { actor: 1 },
    { consented: false },
    { status: "reserve" as const },
    { at: end },
    { callup: 9 },
  ])("excludes self, missing consent, reserves, late replies and unrelated call-ups", patch => {
    expect(run([...path, { ...responded, ...patch }]).team.firstOther).toBe(0);
  });
  it("measures seven days from the individual start and excludes end-of-window clicks", () => {
    const rows = path.map(f => ({ ...f, at: start + 1 }));
    const report = run([
      ...rows,
      { ...responded, at: end },
      {
        at: end,
        order: 6,
        consented: true,
        name: "landing_cta_clicked",
        click: 1,
        intent: "team",
      },
    ]);
    expect(report.team).toMatchObject({ clicks: 0, firstOther: 1 });
  });
});
