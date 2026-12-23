import { notFound } from "next/navigation";
import { getCachedSession } from "@/lib/get-session";
import { listMyTeamSummaries } from "@/lib/team-summaries";
import { PaymentsClient } from "./_components/payments-client";
export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ archive?: string }>;
}) {
  const { archive } = await searchParams;
  if (!archive) return <PaymentsClient />;
  const session = await getCachedSession();
  if (!session) notFound();
  const team = (
    await listMyTeamSummaries(session.user.id, { archivedOnly: true })
  ).find(t => String(t.id) === archive);
  if (!team) notFound();
  return (
    <PaymentsClient
      archive={{
        id: team.id,
        name: team.name,
        manage: team.permissions.includes("payments.manage"),
      }}
    />
  );
}
