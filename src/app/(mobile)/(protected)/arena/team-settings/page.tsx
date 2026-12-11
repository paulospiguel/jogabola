import { redirect } from "next/navigation";

export default async function LegacyTeamSettingsRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ teamId?: string }>;
}) {
  const { teamId } = await searchParams;
  const suffix = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
  redirect(`/arena/team${suffix}`);
}
