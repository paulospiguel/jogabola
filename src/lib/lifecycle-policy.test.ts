import { describe, expect, it } from "vitest";
import {
  evaluateClubClosure,
  evaluateTeamClosure,
  evaluateTeamReactivation,
} from "./lifecycle-policy";

describe("evaluateTeamClosure", () => {
  it("allows permanent deletion and archive for a completely empty active team", () => {
    const decision = evaluateTeamClosure({
      fixturesCount: 0,
      matchSessionsCount: 0,
      paymentsCount: 0,
      futureActiveMatchSessionsCount: 0,
      pendingValidationPaymentsCount: 0,
      isArchived: false,
    });

    expect(decision).toEqual({
      hasHistory: false,
      canDelete: true,
      deleteBlockReason: null,
      canArchive: true,
      archiveBlockReasons: [],
    });
  });

  it("blocks permanent deletion when the team has competitive fixtures, match sessions, or payments", () => {
    expect(
      evaluateTeamClosure({
        fixturesCount: 1,
        matchSessionsCount: 0,
        paymentsCount: 0,
        futureActiveMatchSessionsCount: 0,
        pendingValidationPaymentsCount: 0,
        isArchived: false,
      }),
    ).toMatchObject({
      hasHistory: true,
      canDelete: false,
      deleteBlockReason: "HAS_HISTORY",
      canArchive: true,
    });

    expect(
      evaluateTeamClosure({
        fixturesCount: 0,
        matchSessionsCount: 3,
        paymentsCount: 0,
        futureActiveMatchSessionsCount: 0,
        pendingValidationPaymentsCount: 0,
        isArchived: false,
      }),
    ).toMatchObject({
      hasHistory: true,
      canDelete: false,
      deleteBlockReason: "HAS_HISTORY",
    });

    expect(
      evaluateTeamClosure({
        fixturesCount: 0,
        matchSessionsCount: 0,
        paymentsCount: 2,
        futureActiveMatchSessionsCount: 0,
        pendingValidationPaymentsCount: 0,
        isArchived: false,
      }),
    ).toMatchObject({
      hasHistory: true,
      canDelete: false,
      deleteBlockReason: "HAS_HISTORY",
    });
  });

  it("blocks archiving while active future match sessions or TO_VALIDATE payments exist", () => {
    const decision = evaluateTeamClosure({
      fixturesCount: 0,
      matchSessionsCount: 2,
      paymentsCount: 1,
      futureActiveMatchSessionsCount: 1,
      pendingValidationPaymentsCount: 2,
      isArchived: false,
    });

    expect(decision.canDelete).toBe(false);
    expect(decision.canArchive).toBe(false);
    expect(decision.archiveBlockReasons).toEqual([
      "FUTURE_EVENTS",
      "PENDING_PAYMENTS",
    ]);
  });

  it("blocks both deletion and re-archiving when team is already archived", () => {
    const decision = evaluateTeamClosure({
      fixturesCount: 0,
      matchSessionsCount: 0,
      paymentsCount: 0,
      futureActiveMatchSessionsCount: 0,
      pendingValidationPaymentsCount: 0,
      isArchived: true,
    });

    expect(decision.canDelete).toBe(false);
    expect(decision.deleteBlockReason).toBe("ALREADY_ARCHIVED");
    expect(decision.canArchive).toBe(false);
  });
});

describe("evaluateClubClosure", () => {
  it("allows permanent deletion only when the club has zero teams and zero fixtures", () => {
    expect(
      evaluateClubClosure({
        teamsCount: 0,
        fixturesCount: 0,
        isArchived: false,
      }),
    ).toEqual({
      hasHistory: false,
      canDelete: true,
      deleteBlockReason: null,
      canArchive: true,
    });
  });

  it("blocks permanent deletion and allows archiving when teams or fixtures exist", () => {
    expect(
      evaluateClubClosure({
        teamsCount: 1,
        fixturesCount: 0,
        isArchived: false,
      }),
    ).toEqual({
      hasHistory: true,
      canDelete: false,
      deleteBlockReason: "HAS_HISTORY",
      canArchive: true,
    });

    expect(
      evaluateClubClosure({
        teamsCount: 0,
        fixturesCount: 2,
        isArchived: false,
      }),
    ).toEqual({
      hasHistory: true,
      canDelete: false,
      deleteBlockReason: "HAS_HISTORY",
      canArchive: true,
    });
  });

  it("disallows archiving again when already archived", () => {
    expect(
      evaluateClubClosure({
        teamsCount: 1,
        fixturesCount: 2,
        isArchived: true,
      }),
    ).toEqual({
      hasHistory: true,
      canDelete: false,
      deleteBlockReason: "ALREADY_ARCHIVED",
      canArchive: false,
    });
  });
});

describe("evaluateTeamReactivation", () => {
  it("allows reactivation when active owned teams remain below the plan limit", () => {
    expect(evaluateTeamReactivation("free", 2)).toEqual({
      canReactivate: true,
      reason: null,
    });
  });

  it("blocks reactivation when the owner has reached their active team plan limit", () => {
    expect(evaluateTeamReactivation("free", 3)).toEqual({
      canReactivate: false,
      reason: "PLAN_LIMIT_REACHED",
    });
  });
});
