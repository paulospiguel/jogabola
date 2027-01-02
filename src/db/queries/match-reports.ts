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

interface CorrectMatchInput extends CloseMatchInput {
  /** `closedAt` of the report on screen, so a stale tab cannot overwrite. */
  version: Date;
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

type ReportEvent = typeof matchSessions.$inferSelect;
type ReportResult =
  | { success: true; data: { shareToken: string } }
  | { success: false; error: { code: string } };

const refuse = (code: string) => ({ success: false as const, error: { code } });

/** Lock the event and confirm that the actor may write its report. */
function withReportEvent(
  db: MatchSessionDb,
  { actorId, eventId }: Pick<CloseMatchInput, "actorId" | "eventId">,
  write: (tx: CapacityExecutor, event: ReportEvent) => Promise<ReportResult>,
): Promise<ReportResult> {
  return db.transaction(async tx => {
    const source = await tx.query.matchSessions.findFirst({
      columns: { teamId: true },
      where: eq(matchSessions.id, eventId),
    });
    if (!source) return refuse("EVENT_NOT_FOUND");
    await lockTeamForWrite(tx, source.teamId);
    const [event] = await tx
      .select()
      .from(matchSessions)
      .where(eq(matchSessions.id, eventId))
      .for("update");
    if (!event) return refuse("EVENT_NOT_FOUND");
    const access = await getTeamAccessWithDb(tx, actorId, event.teamId);
    if (
      !accessCan(access, "match.manage") ||
      (await isTeamArchivedWithDb(tx, event.teamId))
    )
      return refuse("FORBIDDEN");
    return write(tx, event);
  });
}

function reportInputError(
  event: ReportEvent,
  { score, participants }: Pick<CloseMatchInput, "score" | "participants">,
) {
  const training =
    resolveEventType(event.title, event.eventType) === "training";
  if (training ? Boolean(score) : !score) return "INVALID_SCORE";
  if (
    participants.some(row => row.goals > 0 && row.status !== "present") ||
    participants.reduce((sum, row) => sum + row.goals, 0) >
      (score?.goalsFor ?? 0)
  )
    return "INVALID_SCORERS";
  return null;
}

export function recordMatchReport(db: MatchSessionDb, input: CloseMatchInput) {
  const { actorId, score, participants } = input;
  return withReportEvent(db, input, async (tx, event) => {
    if (event.status === "completed") return refuse("REPORT_ALREADY_CLOSED");
    if (
      !hasEventEnded(event) ||
      ["canceled", "cancelled"].includes(event.status)
    )
      return refuse("REPORT_UNAVAILABLE");
    const invalid = reportInputError(event, input);
    if (invalid) return refuse(invalid);

    const candidates = await matchReportCandidates(tx, event.id, event.teamId);
    const picked = new Map(participants.map(row => [row.key, row]));
    const keys = new Set(candidates.map(row => row.key));
    if (
      picked.size !== participants.length ||
      participants.some(row => !keys.has(row.key))
    )
      return refuse("ROSTER_CHANGED");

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
          physicalStatus: picked.get(key)?.status ?? "unknown",
          goals: picked.get(key)?.goals ?? 0,
        })),
      );
    await tx
      .update(matchSessions)
      .set({ status: "completed", updatedAt: new Date() })
      .where(eq(matchSessions.id, event.id));
    return { success: true, data: { shareToken: event.shareToken } };
  });
}

export const reportParticipantKey = (id: number) => `participant:${id}`;

/** Fix a closed report. The people in it stay the ones recorded at closing. */
export function correctMatchReport(
  db: MatchSessionDb,
  input: CorrectMatchInput,
) {
  const { actorId, score, participants, version } = input;
  return withReportEvent(db, input, async (tx, event) => {
    const [report] = await tx
      .select({ closedAt: matchReports.closedAt })
      .from(matchReports)
      .where(eq(matchReports.matchSessionId, event.id));
    if (!report) return refuse("REPORT_UNAVAILABLE");
    if (report.closedAt.getTime() !== version.getTime())
      return refuse("REPORT_CHANGED");
    const invalid = reportInputError(event, input);
    if (invalid) return refuse(invalid);

    const recorded = await tx
      .select({ id: matchReportParticipants.id })
      .from(matchReportParticipants)
      .where(eq(matchReportParticipants.matchSessionId, event.id));
    const picked = new Map(participants.map(row => [row.key, row]));
    if (
      picked.size !== recorded.length ||
      participants.length !== recorded.length ||
      recorded.some(({ id }) => !picked.has(reportParticipantKey(id)))
    )
      return refuse("REPORT_CHANGED");

    for (const { id } of recorded) {
      const row = picked.get(reportParticipantKey(id));
      if (row)
        // One transaction connection: its queries run one at a time anyway.
        // react-doctor-disable-next-line react-doctor/async-await-in-loop
        await tx
          .update(matchReportParticipants)
          .set({ physicalStatus: row.status, goals: row.goals })
          .where(eq(matchReportParticipants.id, id));
    }
    await tx
      .update(matchReports)
      .set({
        goalsFor: score?.goalsFor ?? null,
        goalsAgainst: score?.goalsAgainst ?? null,
        closedBy: actorId,
        closedAt: new Date(Math.max(Date.now(), version.getTime() + 1)),
      })
      .where(eq(matchReports.matchSessionId, event.id));
    return { success: true, data: { shareToken: event.shareToken } };
  });
}
