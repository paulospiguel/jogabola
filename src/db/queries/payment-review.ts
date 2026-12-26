import { and, eq, inArray, sql } from "drizzle-orm";
import { PAYMENT_STATUS } from "@/constants/payments";
import {
  matchReservations,
  matchSessions,
  paymentProofs,
  payments,
  teamPaymentSettings,
  teamStaff,
  teams,
} from "@/db/schema";

import type { ProofRequestStatus } from "@/lib/payment-review";

// A crashed worker may have sent the message. An expired claim is uncertain,
// never an automatic retry. Use the same database clock on reads and writes.
export const proofRequestState = sql<ProofRequestStatus | null>`case
  when ${payments.proofRequestStatus} = 'sending'
   and (${payments.proofRequestStartedAt} is null or ${payments.proofRequestStartedAt} <= now() - interval '5 minutes')
    then 'unknown'
  else ${payments.proofRequestStatus}
end`;

// One document per charge, even when an athlete submitted several files.
export const latestProofId = sql<
  number | null
>`(select proof.id from ${paymentProofs} proof where proof.payment_id = ${payments.id} order by proof.created_at desc nulls last, proof.id desc limit 1)`;

// Bind the decision to the payer, charge, latest attachment and the
// current digital destination. Never put account details in the version.
export const reviewVersion = sql<string>`concat(${payments}.xmin::text, ':', ${latestProofId}, ':', (
  select concat(r.xmin::text, ':', m.team_id, ':', s.xmin::text)
  from ${matchReservations} r join ${matchSessions} m on m.id=r.match_session_id
  left join ${teamPaymentSettings} s on s.team_id=m.team_id and ${payments.method} in ('mbway','transfer')
  where r.id=${payments.matchReservationId}
))`;

export function reviewGuard(
  paymentId: number,
  teamId: number,
  userId: string,
  version: string,
  approve: boolean,
) {
  const allowed = [
    PAYMENT_STATUS.PENDING,
    PAYMENT_STATUS.REVIEW_REQUIRED,
    PAYMENT_STATUS.PAID_UNVERIFIED,
    ...(approve
      ? [PAYMENT_STATUS.REJECTED, PAYMENT_STATUS.FAILED]
      : [PAYMENT_STATUS.APPROVED, PAYMENT_STATUS.PAID]),
  ];
  return and(
    eq(payments.id, paymentId),
    sql`exists (select 1 from ${matchReservations} r join ${matchSessions} m on m.id=r.match_session_id where r.id=${payments.matchReservationId} and m.team_id=${teamId})`,
    inArray(payments.status, allowed),
    sql`${reviewVersion} = ${version}`,
    sql`exists (select 1 from ${teams} t where t.id=${teamId} and t.archived_at is null and (t.owner_id=${userId} or exists (select 1 from ${teamStaff} s where s.team_id=t.id and s.user_id=${userId} and 'payments.manage'=any(s.permissions))))`,
  );
}
