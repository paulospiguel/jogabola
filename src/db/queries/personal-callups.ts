import {
  and,
  desc,
  eq,
  gt,
  inArray,
  ne,
  notInArray,
  or,
  sql,
} from "drizzle-orm";
import { PAYMENT_STATUS } from "@/constants/payments";
import { db } from "@/db/client";
import {
  attendance,
  fines,
  matchReservations,
  matchSessions,
  payments,
  teams,
} from "@/db/schema";

/** Next events first, then the most recent past ones. */
export function listPersonalCallups(userId: string, now = new Date()) {
  const upcoming = gt(
    sql`coalesce(${matchSessions.endsAt}, ${matchSessions.startsAt})`,
    sql.param(now, matchSessions.startsAt),
  );
  return db
    .select({
      id: matchSessions.id,
      shareToken: matchSessions.shareToken,
      title: matchSessions.title,
      start: matchSessions.startsAt,
      team: teams.name,
      teamId: matchSessions.teamId,
      rosterOnly: matchSessions.rosterOnly,
      eventStatus: matchSessions.status,
      status: attendance.status,
      ended: sql<boolean>`not (${upcoming})`,
    })
    .from(attendance)
    .innerJoin(matchSessions, eq(matchSessions.id, attendance.matchSessionId))
    .innerJoin(teams, eq(teams.id, matchSessions.teamId))
    .where(
      and(
        eq(attendance.playerId, userId),
        or(
          inArray(attendance.status, [
            "confirmed",
            "reserve",
            "pending",
            "invited",
          ]),
          // A declined event stays reachable while the answer can still change.
          and(eq(attendance.status, "unavailable"), upcoming),
        ),
      ),
    )
    .orderBy(
      sql`${upcoming} desc`,
      sql`case when ${upcoming} then ${matchSessions.startsAt} end asc`,
      desc(matchSessions.startsAt),
      desc(matchSessions.id),
    )
    .limit(50);
}

const outstandingStatuses = [
  PAYMENT_STATUS.PENDING,
  PAYMENT_STATUS.REJECTED,
  PAYMENT_STATUS.FAILED,
];

export function getPersonalBalance(userId: string) {
  return db
    .select({
      currency: payments.currency,
      amount: sql<number>`sum(${payments.amountCents})`.mapWith(Number),
    })
    .from(payments)
    .innerJoin(
      matchReservations,
      eq(matchReservations.id, payments.matchReservationId),
    )
    .innerJoin(
      matchSessions,
      eq(matchSessions.id, matchReservations.matchSessionId),
    )
    .where(
      and(
        eq(matchReservations.playerId, userId),
        ne(matchReservations.status, "cancelled"),
        inArray(payments.status, outstandingStatuses),
        notInArray(matchSessions.status, ["cancelled", "canceled"]),
      ),
    )
    .groupBy(payments.currency);
}

export function listPersonalPayments(userId: string) {
  return db
    .select({
      id: payments.id,
      status: payments.status,
      amount: payments.amountCents,
      currency: payments.currency,
      title: matchSessions.title,
      eventStatus: matchSessions.status,
      shareToken: matchSessions.shareToken,
      team: teams.name,
    })
    .from(payments)
    .innerJoin(
      matchReservations,
      eq(matchReservations.id, payments.matchReservationId),
    )
    .innerJoin(
      matchSessions,
      eq(matchSessions.id, matchReservations.matchSessionId),
    )
    .innerJoin(teams, eq(teams.id, matchSessions.teamId))
    .where(
      and(
        eq(matchReservations.playerId, userId),
        ne(matchReservations.status, "cancelled"),
      ),
    )
    .orderBy(desc(matchSessions.startsAt), desc(payments.id))
    .limit(50);
}

/** The fines that block confirmations. Keep in step with `hasPendingFines`. */
export function listPersonalFines(userId: string) {
  return db
    .select({
      id: fines.id,
      amount: fines.amountCents,
      currency: fines.currency,
      title: matchSessions.title,
      team: teams.name,
    })
    .from(fines)
    .innerJoin(matchSessions, eq(matchSessions.id, fines.matchSessionId))
    .innerJoin(teams, eq(teams.id, matchSessions.teamId))
    .where(
      and(
        eq(fines.playerId, userId),
        eq(fines.status, "pending"),
        eq(fines.teamPolicyApplied, true),
        gt(teams.cancellationFineCents, 0),
      ),
    )
    .orderBy(desc(fines.id));
}

export function paymentNeedsAction(status: string, eventStatus: string) {
  return (
    outstandingStatuses.some(value => value === status) &&
    !["cancelled", "canceled"].includes(eventStatus)
  );
}
