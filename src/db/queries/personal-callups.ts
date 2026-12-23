import { and, desc, eq, inArray, ne, notInArray, sql } from "drizzle-orm";
import { PAYMENT_STATUS } from "@/constants/payments";
import { db } from "@/db/client";
import {
  attendance,
  matchReservations,
  matchSessions,
  payments,
  teams,
} from "@/db/schema";

export function listPersonalCallups(userId: string) {
  return db
    .select({
      id: matchSessions.id,
      shareToken: matchSessions.shareToken,
      title: matchSessions.title,
      start: matchSessions.startsAt,
      team: teams.name,
      eventStatus: matchSessions.status,
      status: attendance.status,
    })
    .from(attendance)
    .innerJoin(matchSessions, eq(matchSessions.id, attendance.matchSessionId))
    .innerJoin(teams, eq(teams.id, matchSessions.teamId))
    .where(
      and(
        eq(attendance.playerId, userId),
        inArray(attendance.status, [
          "confirmed",
          "reserve",
          "pending",
          "invited",
        ]),
      ),
    )
    .orderBy(desc(matchSessions.startsAt), desc(matchSessions.id))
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

export function paymentNeedsAction(status: string, eventStatus: string) {
  return (
    outstandingStatuses.some(value => value === status) &&
    !["cancelled", "canceled"].includes(eventStatus)
  );
}
