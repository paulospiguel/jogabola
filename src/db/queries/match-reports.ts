import { and, asc, eq, ne } from "drizzle-orm";
import { rosterInviteTargets } from "@/db/queries/callup-roster";
import { currentEventAttendance } from "@/db/queries/event-invitations";
import type { MatchSessionDb } from "@/db/queries/match-sessions";
import {
  accessCan,
  getTeamAccessWithDb,
  isTeamArchivedWithDb,
  lockTeamForWrite,
} from "@/db/queries/team-authz";
import {
  attendance,
  matchReportParticipants,
  matchReports,
  matchReservations,
  matchSessions,
  payments,
  players,
  user,
} from "@/db/schema";
import type { CapacityExecutor } from "@/lib/event-capacity";
import { normalizeRosterEmail } from "@/lib/event-roster-access";
import { hasEventEnded } from "@/lib/event-time";
import { resolveEventType } from "@/lib/event-type";
import {
  isSettledPaymentStatus,
  isTerminalPaymentStatus,
} from "@/lib/payment-status";

type Candidate = {
  key: string;
  attendanceId: number | null;
  playerId: string | null;
  rosterContactId: string | null;
  name: string | null;
  confirmed: boolean;
};

export async function matchReportCandidates(
  tx: CapacityExecutor,
  eventId: number,
  teamId: number,
) {
  const [roster, responses] = await Promise.all([
    rosterInviteTargets(tx, teamId),
    tx
      .select({
        attendanceId: attendance.id,
        playerId: attendance.playerId,
        accountName: user.name,
        accountEmail: user.email,
        guestEmail: attendance.guestEmail,
        guestName: attendance.guestName,
        status: attendance.status,
      })
      .from(attendance)
      .leftJoin(user, eq(user.id, attendance.playerId))
      .where(currentEventAttendance(eventId))
      .orderBy(asc(attendance.id)),
  ]);
  const participantIds = new Set(responses.map(row => row.playerId));
  const participantEmails = new Set(
    responses.flatMap(row =>
      [row.accountEmail, row.guestEmail].flatMap(email =>
        email ? [normalizeRosterEmail(email)] : [],
      ),
    ),
  );
  const candidates: Candidate[] = responses.map(row => ({
    key: `attendance:${row.attendanceId}`,
    attendanceId: row.attendanceId,
    playerId: row.playerId,
    rosterContactId: null,
    name: row.accountName ?? row.guestName,
    confirmed: row.status === "confirmed",
  }));
  for (const row of roster) {
    const email = normalizeRosterEmail(row.email);
    if (participantIds.has(row.playerId ?? "") || participantEmails.has(email))
      continue;
    participantEmails.add(email);
    candidates.push({
      key: `roster:${row.id}`,
      attendanceId: null,
      playerId: row.playerId ?? null,
      rosterContactId: row.playerId ? null : row.id,
      name: row.name,
      confirmed: false,
    });
  }
  return candidates.sort(
    (a, b) =>
      Number(b.confirmed) - Number(a.confirmed) ||
      (a.name ?? "").localeCompare(b.name ?? ""),
  );
}

export async function readMatchReport(tx: CapacityExecutor, eventId: number) {
  const [report] = await tx
    .select({
      goalsFor: matchReports.goalsFor,
      goalsAgainst: matchReports.goalsAgainst,
      closedAt: matchReports.closedAt,
      closedByName: user.name,
    })
    .from(matchReports)
    .leftJoin(user, eq(user.id, matchReports.closedBy))
    .where(eq(matchReports.matchSessionId, eventId));
  if (!report) return null;

  const people = await tx
    .select({
      id: matchReportParticipants.id,
      status: matchReportParticipants.physicalStatus,
      goals: matchReportParticipants.goals,
      accountName: user.name,
      guestName: attendance.guestName,
      rosterName: players.displayName,
    })
    .from(matchReportParticipants)
    .leftJoin(user, eq(user.id, matchReportParticipants.playerId))
    .leftJoin(
      attendance,
      eq(attendance.id, matchReportParticipants.attendanceId),
    )
    .leftJoin(players, eq(players.id, matchReportParticipants.rosterContactId))
    .where(eq(matchReportParticipants.matchSessionId, eventId))
    .orderBy(asc(matchReportParticipants.id));
  return {
    ...report,
    participants: people.map(
      ({ id, status, goals, accountName, guestName, rosterName }) => ({
        id,
        status,
        goals,
        name: accountName ?? guestName ?? rosterName,
      }),
    ),
  };
}

export async function matchReportBalance(
  tx: CapacityExecutor,
  eventId: number,
) {
  const rows = await tx
    .select({ status: payments.status, amount: payments.amountCents })
    .from(payments)
    .innerJoin(
      matchReservations,
      eq(matchReservations.id, payments.matchReservationId),
    )
    .where(
      and(
        eq(matchReservations.matchSessionId, eventId),
        ne(matchReservations.status, "cancelled"),
      ),
    );
  let received = 0;
  let outstanding = 0;
  for (const row of rows) {
    if (isSettledPaymentStatus(row.status)) received += row.amount;
    else if (!isTerminalPaymentStatus(row.status)) outstanding += row.amount;
  }
  return { received, outstanding };
}

interface CloseMatchInput {
  actorId: string;
  eventId: number;
  score: { goalsFor: number; goalsAgainst: number } | null;
  participants: {
    key: string;
    status: typeof matchReportParticipants.$inferInsert.physicalStatus;
    goals: number;
  }[];
}

export function recordMatchReport(
  db: MatchSessionDb,
  { actorId, eventId, score, participants }: CloseMatchInput,
) {
  return db.transaction(async tx => {
    const source = await tx.query.matchSessions.findFirst({
      columns: { teamId: true },
      where: eq(matchSessions.id, eventId),
    });
    if (!source)
      return { success: false as const, error: { code: "EVENT_NOT_FOUND" } };
    await lockTeamForWrite(tx, source.teamId);
    const [event] = await tx
      .select()
      .from(matchSessions)
      .where(eq(matchSessions.id, eventId))
      .for("update");
    if (!event)
      return { success: false as const, error: { code: "EVENT_NOT_FOUND" } };
    const access = await getTeamAccessWithDb(tx, actorId, event.teamId);
    if (
      !accessCan(access, "match.manage") ||
      (await isTeamArchivedWithDb(tx, event.teamId))
    )
      return { success: false as const, error: { code: "FORBIDDEN" } };
    if (event.status === "completed")
      return {
        success: false as const,
        error: { code: "REPORT_ALREADY_CLOSED" },
      };
    if (
      !hasEventEnded(event) ||
      ["canceled", "cancelled"].includes(event.status)
    )
      return { success: false as const, error: { code: "REPORT_UNAVAILABLE" } };

    const training =
      resolveEventType(event.title, event.eventType) === "training";
    if (training ? Boolean(score) : !score)
      return { success: false as const, error: { code: "INVALID_SCORE" } };
    if (
      participants.some(row => row.goals > 0 && row.status !== "present") ||
      participants.reduce((sum, row) => sum + row.goals, 0) >
        (score?.goalsFor ?? 0)
    )
      return { success: false as const, error: { code: "INVALID_SCORERS" } };

    const candidates = await matchReportCandidates(tx, event.id, event.teamId);
    const input = new Map(participants.map(row => [row.key, row]));
    const keys = new Set(candidates.map(row => row.key));
    if (
      input.size !== participants.length ||
      participants.some(row => !keys.has(row.key))
    )
      return { success: false as const, error: { code: "ROSTER_CHANGED" } };

    await tx.insert(matchReports).values({
      matchSessionId: event.id,
      closedBy: actorId,
      goalsFor: score?.goalsFor,
      goalsAgainst: score?.goalsAgainst,
    });
    if (candidates.length)
      await tx.insert(matchReportParticipants).values(
        candidates.map(({ key, attendanceId, playerId, rosterContactId }) => ({
          matchSessionId: event.id,
          attendanceId,
          playerId,
          rosterContactId,
          physicalStatus: input.get(key)?.status ?? "unknown",
          goals: input.get(key)?.goals ?? 0,
        })),
      );
    await tx
      .update(matchSessions)
      .set({ status: "completed", updatedAt: new Date() })
      .where(eq(matchSessions.id, event.id));
    return { success: true as const, data: { shareToken: event.shareToken } };
  });
}
