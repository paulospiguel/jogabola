import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db/client";
import { matchReservations, matchSessions, payments } from "@/db/schema";
import { getCachedSession } from "@/lib/get-session";
import { listMyTeamSummaries } from "@/lib/team-summaries";
import { PaymentsClient } from "../_components/payments-client";

// A shared link belongs to the charge's team, regardless of the current
// team picker. Do not silently switch the user's active team.
export default async function PaymentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const paymentId = Number(/^(?:PAY-)?([1-9]\d{0,9})$/.exec(id)?.[1]);
  const session = await getCachedSession();
  if (!session?.user.id || !paymentId || paymentId > 2147483647) notFound();
  const [record] = await db
    .select({ teamId: matchSessions.teamId, payer: matchReservations.playerId })
    .from(payments)
    .innerJoin(
      matchReservations,
      eq(matchReservations.id, payments.matchReservationId),
    )
    .innerJoin(
      matchSessions,
      eq(matchSessions.id, matchReservations.matchSessionId),
    )
    .where(eq(payments.id, paymentId))
    .limit(1);
  if (!record) notFound();
  const teams = await listMyTeamSummaries(session.user.id, {
    includeArchived: true,
  });
  const team = teams.find(item => item.id === record.teamId);
  if (!team) notFound();
  const manage = team.permissions.includes("payments.manage");
  if (!manage && record.payer !== session.user.id) notFound();
  return (
    <PaymentsClient
      paymentId={`PAY-${paymentId}`}
      target={{
        id: team.id,
        name: team.name,
        manage,
        archived: !!team.archivedAt,
      }}
    />
  );
}
