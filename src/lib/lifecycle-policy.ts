import { canCreateTeam } from "@/lib/plan-limits";

export type DeleteBlockReason = "HAS_HISTORY" | "ALREADY_ARCHIVED";
export type TeamArchiveBlockReason = "FUTURE_EVENTS" | "PENDING_PAYMENTS";

export interface TeamClosureFacts {
  fixturesCount: number;
  matchSessionsCount: number;
  paymentsCount: number;
  futureActiveMatchSessionsCount: number;
  pendingValidationPaymentsCount: number;
  isArchived: boolean;
}

export interface TeamClosureDecision {
  hasHistory: boolean;
  canDelete: boolean;
  deleteBlockReason: DeleteBlockReason | null;
  canArchive: boolean;
  archiveBlockReasons: TeamArchiveBlockReason[];
}

export interface ClubClosureFacts {
  teamsCount: number;
  fixturesCount: number;
  isArchived: boolean;
}

export interface ClubClosureDecision {
  hasHistory: boolean;
  canDelete: boolean;
  deleteBlockReason: DeleteBlockReason | null;
  canArchive: boolean;
}

export interface TeamReactivationDecision {
  canReactivate: boolean;
  reason: "PLAN_LIMIT_REACHED" | null;
}

/**
 * Pure two-level closure policy for a team (ADR 0007):
 * - Completely empty teams can be permanently deleted.
 * - Teams with competitive, session, or payment history can only be archived.
 * - Archiving requires resolving future scheduled/confirmed events and TO_VALIDATE proofs first.
 */
export function evaluateTeamClosure(
  facts: TeamClosureFacts,
): TeamClosureDecision {
  const hasHistory =
    facts.fixturesCount > 0 ||
    facts.matchSessionsCount > 0 ||
    facts.paymentsCount > 0;

  const deleteBlockReason: DeleteBlockReason | null = facts.isArchived
    ? "ALREADY_ARCHIVED"
    : hasHistory
      ? "HAS_HISTORY"
      : null;

  const archiveBlockReasons: TeamArchiveBlockReason[] = [];
  if (facts.futureActiveMatchSessionsCount > 0) {
    archiveBlockReasons.push("FUTURE_EVENTS");
  }
  if (facts.pendingValidationPaymentsCount > 0) {
    archiveBlockReasons.push("PENDING_PAYMENTS");
  }

  return {
    hasHistory,
    canDelete: deleteBlockReason === null,
    deleteBlockReason,
    canArchive: !facts.isArchived && archiveBlockReasons.length === 0,
    archiveBlockReasons,
  };
}

/**
 * Pure two-level closure policy for a club (ADR 0007):
 * - Empty clubs (0 attached teams and 0 fixtures) can be permanently deleted.
 * - Clubs with attached teams or fixtures can only be archived in read-only mode.
 */
export function evaluateClubClosure(
  facts: ClubClosureFacts,
): ClubClosureDecision {
  const hasHistory = facts.teamsCount > 0 || facts.fixturesCount > 0;

  const deleteBlockReason: DeleteBlockReason | null = facts.isArchived
    ? "ALREADY_ARCHIVED"
    : hasHistory
      ? "HAS_HISTORY"
      : null;

  return {
    hasHistory,
    canDelete: deleteBlockReason === null,
    deleteBlockReason,
    canArchive: !facts.isArchived,
  };
}

/**
 * Archived teams do not consume active plan capacity, so reactivating one
 * requires room under the owner's active team limit.
 */
export function evaluateTeamReactivation(
  planTier: string | null | undefined,
  activeOwnedTeamsCount: number,
): TeamReactivationDecision {
  if (!canCreateTeam(planTier, activeOwnedTeamsCount)) {
    return { canReactivate: false, reason: "PLAN_LIMIT_REACHED" };
  }
  return { canReactivate: true, reason: null };
}
